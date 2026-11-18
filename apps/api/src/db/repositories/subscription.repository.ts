import type {
  SubscriptionBillingInterval,
  SubscriptionPlan,
  SubscriptionStatus,
} from "@aivo/types";

import type {
  BillingOrderRow,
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

const ORDER_COLUMNS = `id, user_id, invoice_number, provider, plan,
  billing_interval, amount_vnd, price_version, channel, status,
  provider_transaction_id, paid_at, created_at, updated_at`;

/**
 * Map a row of the order table onto the row of the domain.
 */
function mapOrder(row: Record<string, unknown>): BillingOrderRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    invoiceNumber: String(row["invoice_number"]),
    provider: String(row["provider"]),
    plan: String(row["plan"]) as SubscriptionPlan,
    billingInterval: String(row["billing_interval"]) as SubscriptionBillingInterval,
    amountVnd: Number(row["amount_vnd"]),
    priceVersion: String(row["price_version"]),
    channel: String(row["channel"]),
    status: String(row["status"]) as BillingOrderRow["status"],
    providerTransactionId:
      (row["provider_transaction_id"] as string | null) ?? null,
    paidAt: (row["paid_at"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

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
             (id, user_id, type, provider, provider_event_id, plan, status,
              payload, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
        )
        .bind(
          input.id,
          input.userId,
          input.type,
          input.provider ?? null,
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
        .bind(input.id, input.provider ?? null, input.providerEventId)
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
      // One reservation becomes one used unit. The other reservations in
      // flight stay reserved, so a request that fails afterwards still gives
      // its own unit back.
      await db
        .prepare(
          `UPDATE feature_usage
           SET used = used + 1, reserved = MAX(0, reserved - 1),
               updated_at = ?4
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

    async startTrialOnce(input) {
      // A single conditional statement: the row is created, or an existing
      // row is updated only when it never had a trial and is not paid. Two
      // concurrent calls therefore never both grant a trial.
      const result = await db
        .prepare(
          `INSERT INTO subscription
             (id, user_id, plan, status, billing_interval, trial_started_at,
              trial_ends_at, current_period_started_at, current_period_ends_at,
              cancel_at_period_end, price_version, provider,
              provider_customer_id, provider_subscription_id, created_at,
              updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14,
                   ?15, ?15)
           ON CONFLICT (user_id) DO UPDATE SET
             plan = excluded.plan,
             status = excluded.status,
             billing_interval = excluded.billing_interval,
             trial_started_at = excluded.trial_started_at,
             trial_ends_at = excluded.trial_ends_at,
             current_period_started_at = excluded.current_period_started_at,
             current_period_ends_at = excluded.current_period_ends_at,
             cancel_at_period_end = excluded.cancel_at_period_end,
             price_version = excluded.price_version,
             updated_at = excluded.updated_at
           WHERE subscription.trial_started_at IS NULL
             AND subscription.status NOT IN ('ACTIVE', 'PAST_DUE')`,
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
        )
        .run();

      return Number(result?.meta?.changes ?? 0) > 0;
    },

    async claimTrialKeys(userId, claims, now) {
      if (claims.length === 0) {
        return { conflict: false };
      }

      await db.batch(
        claims.map((claim) =>
          db
            .prepare(
              `INSERT OR IGNORE INTO trial_claim
                 (claim_key, kind, user_id, created_at)
               VALUES (?1, ?2, ?3, ?4)`,
            )
            .bind(claim.key, claim.kind, userId, now),
        ),
      );

      const placeholders = claims.map((_, index) => `?${index + 1}`).join(", ");

      const result = await db
        .prepare(
          `SELECT user_id FROM trial_claim WHERE claim_key IN (${placeholders})`,
        )
        .bind(...claims.map((claim) => claim.key))
        .all<{ user_id: string }>();

      const owners = (result?.results ?? []).map((row) => String(row.user_id));

      return { conflict: owners.some((owner) => owner !== userId) };
    },

    async createOrder(input) {
      await db
        .prepare(
          `INSERT INTO billing_order
             (id, user_id, invoice_number, provider, plan, billing_interval,
              amount_vnd, price_version, channel, status,
              provider_transaction_id, paid_at, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)`,
        )
        .bind(
          input.id,
          input.userId,
          input.invoiceNumber,
          input.provider,
          input.plan,
          input.billingInterval,
          input.amountVnd,
          input.priceVersion,
          input.channel,
          input.status,
          input.providerTransactionId,
          input.paidAt,
          input.createdAt,
          input.updatedAt,
        )
        .run();
    },

    async findOrderByInvoice(invoiceNumber) {
      const result = await db
        .prepare(
          `SELECT ${ORDER_COLUMNS}
           FROM billing_order
           WHERE invoice_number = ?1`,
        )
        .bind(invoiceNumber)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapOrder(row) : null;
    },

    async markOrderPaid(input) {
      const result = await db
        .prepare(
          `UPDATE billing_order
           SET status = 'PAID', provider_transaction_id = ?2, paid_at = ?3,
               updated_at = ?3
           WHERE invoice_number = ?1 AND status = 'PENDING'`,
        )
        .bind(input.invoiceNumber, input.providerTransactionId, input.now)
        .run();

      return Number(result?.meta?.changes ?? 0) > 0;
    },

    async markOrderFailed(invoiceNumber, now) {
      await db
        .prepare(
          `UPDATE billing_order
           SET status = 'FAILED', updated_at = ?2
           WHERE invoice_number = ?1 AND status = 'PENDING'`,
        )
        .bind(invoiceNumber, now)
        .run();
    },
  };
}
