import type {
  SubscriptionBillingInterval,
  SubscriptionPlan,
  SubscriptionStatus,
} from "@aivo/types";

import type {
  FeatureUsageRow,
  SaveSubscriptionEventInput,
  SaveSubscriptionInput,
  SubscriptionEventRow,
  SubscriptionRepository,
  SubscriptionRow,
  UsageReservationResult,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Map a row of the subscription table onto the row of the domain.
 */
function mapSubscription(row: Record<string, unknown>): SubscriptionRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    plan: String(row["plan"]) as SubscriptionPlan,
    status: String(row["status"]) as SubscriptionStatus,
    billingInterval:
      (row["billing_interval"] as SubscriptionBillingInterval | null) ?? null,
    trialStartedAt: (row["trial_started_at"] as string | null) ?? null,
    trialEndsAt: (row["trial_ends_at"] as string | null) ?? null,
    currentPeriodStartedAt:
      (row["current_period_started_at"] as string | null) ?? null,
    currentPeriodEndsAt: (row["current_period_ends_at"] as string | null) ?? null,
    cancelAtPeriodEnd: Number(row["cancel_at_period_end"] ?? 0) === 1,
    priceVersion: (row["price_version"] as string | null) ?? null,
    provider: (row["provider"] as string | null) ?? null,
    providerCustomerId: (row["provider_customer_id"] as string | null) ?? null,
    providerSubscriptionId:
      (row["provider_subscription_id"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

/**
 * Map a row of the event table onto the row of the domain.
 */
function mapEvent(row: Record<string, unknown>): SubscriptionEventRow {
  let payload: Record<string, unknown> | null = null;

  try {
    const parsed = JSON.parse(String(row["payload"] ?? "")) as unknown;

    if (parsed !== null && typeof parsed === "object") {
      payload = parsed as Record<string, unknown>;
    }
  } catch {
    // The column is not valid JSON: the event simply carries no payload.
  }

  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    type: String(row["type"]),
    providerEventId: (row["provider_event_id"] as string | null) ?? null,
    plan: (row["plan"] as SubscriptionPlan | null) ?? null,
    status: (row["status"] as SubscriptionStatus | null) ?? null,
    payload,
    createdAt: String(row["created_at"]),
  };
}

/**
 * Map a row of the usage table onto the row of the domain.
 */
function mapUsage(row: Record<string, unknown>): FeatureUsageRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    feature: String(row["feature"]),
    window: String(row["window"]),
    windowStart: String(row["window_start"]),
    windowEnd: String(row["window_end"]),
    used: Number(row["used"] ?? 0),
    reserved: Number(row["reserved"] ?? 0),
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

const SUBSCRIPTION_COLUMNS = `id, user_id, plan, status, billing_interval,
  trial_started_at, trial_ends_at, current_period_started_at,
  current_period_ends_at, cancel_at_period_end, price_version, provider,
  provider_customer_id, provider_subscription_id, created_at, updated_at`;

const EVENT_COLUMNS = `id, user_id, type, provider_event_id, plan, status,
  payload, created_at`;

const USAGE_COLUMNS = `id, user_id, feature, window, window_start, window_end,
  used, reserved, created_at, updated_at`;

/**
 * Create the D1 backed subscription repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL.
 */
export function createD1SubscriptionRepository(
  db: D1Database,
): SubscriptionRepository {
  return {
    async findSubscription(userId: string) {
      const result = await db
        .prepare(
          `SELECT ${SUBSCRIPTION_COLUMNS}
           FROM subscription
           WHERE user_id = ?1`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapSubscription(row) : null;
    },

    async saveSubscription(input: SaveSubscriptionInput) {
      await db
        .prepare(
          `INSERT INTO subscription
             (id, user_id, plan, status, billing_interval, trial_started_at,
              trial_ends_at, current_period_started_at, current_period_ends_at,
              cancel_at_period_end, price_version, provider,
              provider_customer_id, provider_subscription_id, created_at,
              updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14,
                   ?15, ?16)
           ON CONFLICT (user_id) DO UPDATE SET
             plan = ?3,
             status = ?4,
             billing_interval = ?5,
             trial_started_at = ?6,
             trial_ends_at = ?7,
             current_period_started_at = ?8,
             current_period_ends_at = ?9,
             cancel_at_period_end = ?10,
             price_version = ?11,
             provider = ?12,
             provider_customer_id = ?13,
             provider_subscription_id = ?14,
             updated_at = ?16`,
        )
        .bind(
          input.id,
          input.userId,
          input.plan,
          input.status,
          input.billingInterval,
          input.trialStartedAt,
          input.trialEndsAt,
          input.currentPeriodStartedAt,
          input.currentPeriodEndsAt,
          input.cancelAtPeriodEnd ? 1 : 0,
          input.priceVersion,
          input.provider,
          input.providerCustomerId,
          input.providerSubscriptionId,
          input.now,
          input.now,
        )
        .run();

      const stored = await this.findSubscription(input.userId);

      if (!stored) {
        throw new Error(
          "The subscription could not be read after saving it.",
        );
      }

      return stored;
    },

    async listEvents(userId: string, limit: number) {
      const result = await db
        .prepare(
          `SELECT ${EVENT_COLUMNS}
           FROM subscription_event
           WHERE user_id = ?1
           ORDER BY created_at DESC
           LIMIT ?2`,
        )
        .bind(userId, limit)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapEvent);
    },

    async saveEvent(input: SaveSubscriptionEventInput) {
      // The unique index on `(provider, provider_event_id)` makes the
      // processing of a webhook idempotent: a repeated event is ignored.
      await db
        .prepare(
          `INSERT OR IGNORE INTO subscription_event
             (id, user_id, type, provider_event_id, plan, status, payload,
              created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
        )
        .bind(
          input.id,
          input.userId,
          input.type,
          input.providerEventId,
          input.plan,
          input.status,
          JSON.stringify(input.payload ?? {}),
          input.now,
        )
        .run();

      const result = await db
        .prepare(
          `SELECT ${EVENT_COLUMNS}
           FROM subscription_event
           WHERE id = ?1 OR (provider = ?2 AND provider_event_id = ?3)
           ORDER BY created_at DESC
           LIMIT 1`,
        )
        .bind(input.id, input.provider, input.providerEventId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);

      if (!row) {
        throw new Error(
          "The event of the subscription could not be read after saving it.",
        );
      }

      return mapEvent(row);
    },

    async findUsage(userId: string, feature: string, windowStart: string) {
      const result = await db
        .prepare(
          `SELECT ${USAGE_COLUMNS}
           FROM feature_usage
           WHERE user_id = ?1 AND feature = ?2 AND window_start = ?3`,
        )
        .bind(userId, feature, windowStart)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapUsage(row) : null;
    },

    async listUsage(userId: string) {
      const result = await db
        .prepare(
          `SELECT ${USAGE_COLUMNS}
           FROM feature_usage
           WHERE user_id = ?1
           ORDER BY window_start DESC`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapUsage);
    },

    async reserveUsage(input): Promise<UsageReservationResult> {
      // The counter is created without a limit and is only incremented when
      // the user is still below the limit of the plan. The whole statement is
      // a single write, so two concurrent requests never both succeed.
      await db
        .prepare(
          `INSERT INTO feature_usage
             (id, user_id, feature, window, window_start, window_end, used,
              reserved, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 0, ?7, ?7)
           ON CONFLICT (user_id, feature, window_start) DO NOTHING`,
        )
        .bind(
          input.id,
          input.userId,
          input.feature,
          input.window,
          input.windowStart,
          input.windowEnd,
          input.now,
        )
        .run();

      const statement = input.limit === null
        ? `UPDATE feature_usage
           SET reserved = reserved + 1, updated_at = ?4
           WHERE user_id = ?1 AND feature = ?2 AND window_start = ?3`
        : `UPDATE feature_usage
           SET reserved = reserved + 1, updated_at = ?4
           WHERE user_id = ?1 AND feature = ?2 AND window_start = ?3
             AND used + reserved < ?5`;

      const bound =
        input.limit === null
          ? [
              input.userId,
              input.feature,
              input.windowStart,
              input.now,
            ]
          : [
              input.userId,
              input.feature,
              input.windowStart,
              input.now,
              input.limit,
            ];

      const result = await db.prepare(statement).bind(...bound).run();

      const changes = Number(result?.meta?.changes ?? 0);

      if (changes === 0) {
        const current = await this.findUsage(
          input.userId,
          input.feature,
          input.windowStart,
        );

        const used = current?.used ?? 0;

        return {
          granted: false,
          used,
          remaining: input.limit === null ? null : Math.max(0, input.limit - used),
        };
      }

      const current = await this.findUsage(
        input.userId,
        input.feature,
        input.windowStart,
      );

      const used = current?.used ?? 0;

      return {
        granted: true,
        used,
        remaining: input.limit === null ? null : Math.max(0, input.limit - used),
      };
    },

    async commitUsage(input) {
      await db
        .prepare(
          `UPDATE feature_usage
           SET used = used + reserved, reserved = 0, updated_at = ?4
           WHERE user_id = ?1 AND feature = ?2 AND window_start = ?3`,
        )
        .bind(input.userId, input.feature, input.windowStart, input.now)
        .run();
    },

    async releaseUsage(input) {
      await db
        .prepare(
          `UPDATE feature_usage
           SET reserved = MAX(0, reserved - 1), updated_at = ?4
           WHERE user_id = ?1 AND feature = ?2 AND window_start = ?3`,
        )
        .bind(input.userId, input.feature, input.windowStart, input.now)
        .run();
    },
  };
}
