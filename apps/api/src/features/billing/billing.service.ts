import type {
  Entitlement,
  FeatureUsage,
  PlanPricing,
  Subscription,
  SubscriptionFeature,
  SubscriptionPlan,
  SubscriptionStatus,
  TrialState,
} from "@aivo/types";

import type {
  BillingOrderRow,
  SubscriptionRepository,
  SubscriptionRow,
  UsageReservationResult,
} from "../../db/types";
import { generateToken } from "../auth/crypto";

import type { BillingConfig } from "./billing.config";
import { entitlementsOf, planOf, TRIAL_PLAN } from "./billing.config";
import { SubscriptionError, subscriptionErrors } from "./billing.errors";
import { buildTrialClaims, type TrialIdentity } from "./trial-claims";

/**
 * The dependencies of the subscription service.
 *
 * The service never talks to D1 directly: it goes through the repository, so
 * the whole domain can be tested without a database.
 */
export type BillingServiceDependencies = {
  repository: SubscriptionRepository;
  config: BillingConfig;
  /** The moment the service considers to be now. */
  now: () => Date;
  /**
   * What is known about the identity of a user: the emails, the phone
   * numbers and the OAuth identities the trial is bound to.
   *
   * Without it, the trial is bound to the account only.
   */
  trialIdentity?: (userId: string) => Promise<TrialIdentity>;
  /** The secret the keys of the trial claims are derived with. */
  claimSecret?: string;
};

/**
 * The secret of the claims when none is configured.
 *
 * It only keeps the tests and a local Worker working: a deployed Worker
 * passes `AUTH_SESSION_SECRET`.
 */
const DEFAULT_CLAIM_SECRET = "aivo-trial-claim";

/** The name of the SePay provider, stored with the orders and the plan. */
export const SEPAY_PROVIDER = "sepay";

/**
 * The window a quota is counted in, with its bounds.
 *
 * The window is owned by the server: a week starts on a Monday and a month
 * is a calendar month, both in UTC. Two clients therefore never count a
 * quota differently.
 */
export type QuotaPeriod = {
  window: Entitlement["window"];
  /** The moment the window starts, as an ISO timestamp. */
  start: string;
  /** The moment the window ends, as an ISO timestamp. */
  end: string;
};

/**
 * The state of the subscription of a user, as the API resolved it.
 */
export type ResolvedSubscription = {
  /** The stored subscription, when the user has one. */
  subscription: Subscription | null;
  /** The plan the user has right now. */
  plan: SubscriptionPlan;
  /** The status the user has right now. */
  status: SubscriptionStatus;
  /** The entitlements of the plan. */
  entitlements: Entitlement[];
  /** The state of the trial. */
  trial: TrialState;
};

/**
 * The subscription domain.
 *
 * The service is the only authority of a paid access: it resolves the
 * entitlements of a user from the plan catalogue of the server, it starts the
 * trial exactly once and it meters the usage of the paid features.
 *
 * The trial expires without a background job: the expiry is evaluated when
 * the subscription is read, so a user who comes back after seven days finds
 * the Free plan without anything having to run in the background.
 */
export class BillingService {
  private readonly repository: SubscriptionRepository;
  private readonly config: BillingConfig;
  private readonly now: () => Date;
  private readonly trialIdentity:
    | ((userId: string) => Promise<TrialIdentity>)
    | null;
  private readonly claimSecret: string;

  constructor(dependencies: BillingServiceDependencies) {
    this.repository = dependencies.repository;
    this.config = dependencies.config;
    this.now = dependencies.now;
    this.trialIdentity = dependencies.trialIdentity ?? null;
    this.claimSecret = dependencies.claimSecret || DEFAULT_CLAIM_SECRET;
  }

  /**
   * The catalogue of the plans.
   *
   * The catalogue is public: the clients read it to build the pricing page
   * and the paywall, so a price is never hardcoded in a client.
   */
  listPlans(): { plans: PlanPricing[] } {
    return {
      plans: [planOf("FREE"), planOf("PLUS"), planOf("PRO")],
    };
  }

  /**
   * The state of the subscription of a user.
   */
  async getSubscription(userId: string): Promise<ResolvedSubscription> {
    const row = await this.repository.findSubscription(userId);
    const now = this.now();

    const trial = this.resolveTrial(row, now);

    if (!row) {
      return {
        subscription: null,
        plan: "FREE",
        status: "FREE",
        entitlements: entitlementsOf("FREE"),
        trial,
      };
    }

    if (this.isExpired(row, now)) {
      // The subscription is over: the user falls back to the Free plan and
      // the history of the user stays untouched.
      return {
        subscription: this.toSubscription(row),
        plan: "FREE",
        status: "EXPIRED",
        entitlements: entitlementsOf("FREE"),
        trial,
      };
    }

    const plan = row.status === "TRIALING" ? TRIAL_PLAN : row.plan;
    const status: SubscriptionStatus =
      row.status === "TRIALING" ? "TRIALING" : row.status;

    return {
      subscription: this.toSubscription(row),
      plan,
      status,
      entitlements: entitlementsOf(plan),
      trial,
    };
  }

  /**
   * The entitlements of a user.
   */
  async getEntitlements(userId: string): Promise<{
    plan: SubscriptionPlan;
    status: SubscriptionStatus;
    entitlements: Entitlement[];
  }> {
    const resolved = await this.getSubscription(userId);

    return {
      plan: resolved.plan,
      status: resolved.status,
      entitlements: resolved.entitlements,
    };
  }

  /**
   * The usage of the features of a user in their current window.
   */
  async getUsage(userId: string): Promise<{ usages: FeatureUsage[] }> {
    const resolved = await this.getSubscription(userId);
    const rows = await this.repository.listUsage(userId);

    const usages: FeatureUsage[] = [];

    for (const entitlement of resolved.entitlements) {
      const period = this.quotaPeriod(entitlement.window);
      const row = rows.find(
        (candidate) =>
          candidate.feature === entitlement.feature &&
          candidate.windowStart === period.start,
      );

      const used = row?.used ?? 0;

      usages.push({
        feature: entitlement.feature,
        window: entitlement.window,
        used,
        limit: entitlement.limit,
        remaining:
          entitlement.limit === null
            ? null
            : Math.max(0, entitlement.limit - used),
        resetsAt: period.end,
      });
    }

    return { usages };
  }

  /**
   * The state of the trial of a user.
   */
  async getTrial(userId: string): Promise<{ trial: TrialState }> {
    const row = await this.repository.findSubscription(userId);

    return { trial: this.resolveTrial(row, this.now()) };
  }

  /**
   * Start the trial of a user.
   *
   * The trial starts after the onboarding, once per user, and it needs no
   * card. A repeated call never starts a second trial: the existing trial is
   * returned instead.
   */
  async startTrial(
    userId: string,
    extra: { phones?: string[] } = {},
  ): Promise<ResolvedSubscription> {
    const existing = await this.repository.findSubscription(userId);
    const now = this.now();

    if (existing && existing.trialStartedAt !== null) {
      // The trial of the user was already started: it is never granted twice.
      return this.getSubscription(userId);
    }

    if (
      existing &&
      (existing.status === "ACTIVE" || existing.status === "PAST_DUE")
    ) {
      // The user already pays for a plan: the trial is never granted on top
      // of a paid subscription.
      return this.getSubscription(userId);
    }

    const startsAt = now.toISOString();

    // The trial is bound to the account, to the OAuth identities, to the
    // emails and to the phone numbers of the user. A second account that
    // shares one of them with an account that already had a trial gets none.
    const identity = this.trialIdentity
      ? await this.trialIdentity(userId)
      : { emails: [], phones: [], identities: [] };

    const claims = await buildTrialClaims(this.claimSecret, userId, {
      ...identity,
      phones: [...identity.phones, ...(extra.phones ?? [])],
    });

    const { conflict } = await this.repository.claimTrialKeys(
      userId,
      claims,
      startsAt,
    );

    if (conflict) {
      await this.repository.saveEvent({
        id: generateToken(16),
        userId,
        type: "TRIAL_REFUSED",
        providerEventId: null,
        plan: null,
        status: null,
        // The payload never holds the email or the phone number.
        payload: { reason: "ALREADY_CLAIMED" },
        now: startsAt,
      });

      return this.getSubscription(userId);
    }

    const endsAt = new Date(
      now.getTime() + this.config.trialDays * 86_400_000,
    ).toISOString();

    const granted = await this.repository.startTrialOnce({
      id: existing?.id ?? generateToken(16),
      userId,
      plan: TRIAL_PLAN,
      status: "TRIALING",
      billingInterval: null,
      trialStartedAt: startsAt,
      trialEndsAt: endsAt,
      currentPeriodStartedAt: startsAt,
      currentPeriodEndsAt: endsAt,
      cancelAtPeriodEnd: false,
      priceVersion: planOf(TRIAL_PLAN).priceVersion,
      provider: null,
      providerCustomerId: null,
      providerSubscriptionId: null,
      now: startsAt,
    });

    if (!granted) {
      // A concurrent call granted the trial first: it is never granted twice.
      return this.getSubscription(userId);
    }

    await this.repository.saveEvent({
      id: generateToken(16),
      userId,
      type: "TRIAL_STARTED",
      providerEventId: null,
      plan: TRIAL_PLAN,
      status: "TRIALING",
      payload: { startsAt, endsAt },
      now: startsAt,
    });

    return this.getSubscription(userId);
  }

  /**
   * Give a user the plan of a paid order.
   *
   * The purchase is prepaid: one month or twelve months, with no automatic
   * renewal. A purchase of the plan the user already has extends the
   * current period; any other purchase starts a new period now.
   *
   * The call is idempotent: the invoice of the last applied order is stored
   * with the subscription, so a repeated notification never extends the
   * period twice.
   *
   * @returns True when this call applied the order.
   */
  async activateOrder(order: BillingOrderRow): Promise<boolean> {
    const row = await this.repository.findSubscription(order.userId);
    const now = this.now();
    const nowIso = now.toISOString();

    if (row && row.providerSubscriptionId === order.invoiceNumber) {
      return false;
    }

    const extendsCurrent =
      row !== null &&
      row.status === "ACTIVE" &&
      row.plan === order.plan &&
      row.currentPeriodEndsAt !== null &&
      new Date(row.currentPeriodEndsAt).getTime() > now.getTime();

    const periodStart = extendsCurrent
      ? new Date(row.currentPeriodEndsAt as string)
      : now;
    const periodEnd = addUtcMonths(
      periodStart,
      order.billingInterval === "ANNUAL" ? 12 : 1,
    );

    await this.repository.saveSubscription({
      id: row?.id ?? generateToken(16),
      userId: order.userId,
      plan: order.plan,
      status: "ACTIVE",
      billingInterval: order.billingInterval,
      // The trial stays recorded, so it is never granted again.
      trialStartedAt: row?.trialStartedAt ?? null,
      trialEndsAt: row?.trialEndsAt ?? null,
      currentPeriodStartedAt: extendsCurrent
        ? (row.currentPeriodStartedAt ?? nowIso)
        : nowIso,
      currentPeriodEndsAt: periodEnd.toISOString(),
      // A prepaid period is never renewed by itself.
      cancelAtPeriodEnd: true,
      priceVersion: order.priceVersion,
      provider: order.provider,
      providerCustomerId: null,
      providerSubscriptionId: order.invoiceNumber,
      now: nowIso,
    });

    await this.repository.saveEvent({
      id: generateToken(16),
      userId: order.userId,
      type: "PAYMENT_SUCCEEDED",
      provider: order.provider,
      providerEventId: order.providerTransactionId ?? order.invoiceNumber,
      plan: order.plan,
      status: "ACTIVE",
      payload: {
        invoiceNumber: order.invoiceNumber,
        amountVnd: order.amountVnd,
        billingInterval: order.billingInterval,
        periodEndsAt: periodEnd.toISOString(),
      },
      now: nowIso,
    });

    return true;
  }

  /**
   * Cancel the subscription of a user.
   *
   * The cancellation takes effect at the end of the paid period: the user
   * keeps what they paid for, and the history of the user is never deleted.
   */
  async cancel(userId: string): Promise<ResolvedSubscription> {
    const row = await this.repository.findSubscription(userId);
    const now = this.now();

    if (!row || row.status === "FREE" || row.status === "EXPIRED") {
      throw subscriptionErrors.nothingToCancel();
    }

    if (row.cancelAtPeriodEnd) {
      return this.getSubscription(userId);
    }

    await this.repository.saveSubscription({
      ...this.toSaveInput(row),
      cancelAtPeriodEnd: true,
      now: now.toISOString(),
    });

    await this.repository.saveEvent({
      id: generateToken(16),
      userId,
      type: "SUBSCRIPTION_CANCELED",
      providerEventId: null,
      plan: row.plan,
      status: row.status,
      payload: { cancelAtPeriodEnd: true },
      now: now.toISOString(),
    });

    return this.getSubscription(userId);
  }

  /**
   * Resume the subscription of a user.
   *
   * A user who cancelled keeps the access until the end of the period; the
   * resume removes the flag, so the renewal happens.
   */
  async resume(userId: string): Promise<ResolvedSubscription> {
    const row = await this.repository.findSubscription(userId);
    const now = this.now();

    if (!row) {
      throw subscriptionErrors.nothingToCancel();
    }

    if (!row.cancelAtPeriodEnd || row.provider === SEPAY_PROVIDER) {
      // A prepaid period is never renewed by itself: there is nothing to
      // resume, the user buys the next period instead.
      return this.getSubscription(userId);
    }

    await this.repository.saveSubscription({
      ...this.toSaveInput(row),
      cancelAtPeriodEnd: false,
      now: now.toISOString(),
    });

    await this.repository.saveEvent({
      id: generateToken(16),
      userId,
      type: "SUBSCRIPTION_RESUMED",
      providerEventId: null,
      plan: row.plan,
      status: row.status,
      payload: {},
      now: now.toISOString(),
    });

    return this.getSubscription(userId);
  }

  /**
   * Reserve one unit of the quota of a feature.
   *
   * The reservation is atomic: two concurrent requests never both succeed
   * when the user is below the limit. The caller commits the reservation when
   * the operation succeeded and releases it when it failed, so a failing
   * provider call never costs the user a unit.
   */
  async reserve(
    userId: string,
    feature: SubscriptionFeature,
  ): Promise<{ reservation: UsageReservationResult; period: QuotaPeriod }> {
    const resolved = await this.getSubscription(userId);
    const entitlement = resolved.entitlements.find(
      (candidate) => candidate.feature === feature,
    );

    if (!entitlement || !entitlement.enabled) {
      throw subscriptionErrors.featureLocked(feature);
    }

    const period = this.quotaPeriod(entitlement.window);

    const reservation = await this.repository.reserveUsage({
      id: generateToken(16),
      userId,
      feature,
      window: entitlement.window,
      windowStart: period.start,
      windowEnd: period.end,
      limit: entitlement.limit,
      now: this.now().toISOString(),
    });

    if (!reservation.granted) {
      throw subscriptionErrors.quotaExceeded(feature);
    }

    return { reservation, period };
  }

  /**
   * Commit a reservation of the quota of a feature.
   */
  async commit(
    userId: string,
    feature: SubscriptionFeature,
    period: QuotaPeriod,
  ): Promise<void> {
    await this.repository.commitUsage({
      userId,
      feature,
      windowStart: period.start,
      now: this.now().toISOString(),
    });
  }

  /**
   * Release a reservation of the quota of a feature.
   */
  async release(
    userId: string,
    feature: SubscriptionFeature,
    period: QuotaPeriod,
  ): Promise<void> {
    await this.repository.releaseUsage({
      userId,
      feature,
      windowStart: period.start,
      now: this.now().toISOString(),
    });
  }

  /**
   * The number of days of history a plan may read.
   *
   * A `null` value means the whole history: the Pro plan has no bound.
   */
  async historyDays(userId: string): Promise<number | null> {
    const resolved = await this.getSubscription(userId);
    const entitlement = resolved.entitlements.find(
      (candidate) => candidate.feature === "HISTORY_DAYS",
    );

    if (!entitlement || !entitlement.enabled) {
      return 7;
    }

    return entitlement.limit;
  }

  /**
   * The window of a quota.
   *
   * The window of a feature that is not metered never ends: it is the moment
   * of the call, so the screen always shows a moment.
   */
  quotaPeriod(window: Entitlement["window"]): QuotaPeriod {
    const now = this.now();

    if (window === "NONE") {
      return {
        window,
        start: now.toISOString(),
        end: now.toISOString(),
      };
    }

    if (window === "DAILY") {
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
      );
      const end = new Date(start.getTime() + 86_400_000);

      return {
        window,
        start: start.toISOString(),
        end: end.toISOString(),
      };
    }

    if (window === "WEEKLY") {
      // A week starts on a Monday: the day of the week is brought back into
      // the range from 0 (Sunday) to 6 (Saturday).
      const midnight = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
      );
      const dayOfWeek = midnight.getUTCDay();
      const offset = (dayOfWeek + 6) % 7;
      const start = new Date(midnight.getTime() - offset * 86_400_000);
      const end = new Date(start.getTime() + 7 * 86_400_000);

      return {
        window,
        start: start.toISOString(),
        end: end.toISOString(),
      };
    }

    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const end = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
    );

    return {
      window,
      start: start.toISOString(),
      end: end.toISOString(),
    };
  }

  /**
   * The state of the trial of a user, read from the stored subscription.
   */
  private resolveTrial(
    row: SubscriptionRow | null,
    now: Date,
  ): TrialState {
    if (!row || row.trialStartedAt === null || row.trialEndsAt === null) {
      return {
        eligible: true,
        active: false,
        startedAt: null,
        endsAt: null,
        daysRemaining: null,
        trialDays: this.config.trialDays,
      };
    }

    const endsAt = new Date(row.trialEndsAt);
    const active =
      row.status === "TRIALING" && endsAt.getTime() > now.getTime();

    const daysRemaining = active
      ? Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / 86_400_000))
      : 0;

    return {
      eligible: false,
      active,
      startedAt: row.trialStartedAt,
      endsAt: row.trialEndsAt,
      daysRemaining: active ? daysRemaining : 0,
      trialDays: this.config.trialDays,
    };
  }

  /**
   * True when the subscription of the user is over.
   */
  private isExpired(row: SubscriptionRow, now: Date): boolean {
    if (row.status === "TRIALING") {
      return (
        row.trialEndsAt !== null &&
        new Date(row.trialEndsAt).getTime() <= now.getTime()
      );
    }

    if (row.status === "ACTIVE" || row.status === "PAST_DUE") {
      return (
        row.currentPeriodEndsAt !== null &&
        new Date(row.currentPeriodEndsAt).getTime() <= now.getTime()
      );
    }

    return row.status === "EXPIRED" || row.status === "CANCELED";
  }

  /**
   * Map a row of the subscription table onto the contract of the clients.
   */
  private toSubscription(row: SubscriptionRow): Subscription {
    return {
      id: row.id,
      userId: row.userId,
      plan: row.plan,
      status: row.status,
      billingInterval: row.billingInterval,
      trialStartedAt: row.trialStartedAt,
      trialEndsAt: row.trialEndsAt,
      currentPeriodStartedAt: row.currentPeriodStartedAt,
      currentPeriodEndsAt: row.currentPeriodEndsAt,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
      provider: row.provider,
      providerCustomerId: row.providerCustomerId,
      providerSubscriptionId: row.providerSubscriptionId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Map a row of the subscription table onto the input of the repository.
   */
  private toSaveInput(row: SubscriptionRow) {
    return {
      id: row.id,
      userId: row.userId,
      plan: row.plan,
      status: row.status,
      billingInterval: row.billingInterval,
      trialStartedAt: row.trialStartedAt,
      trialEndsAt: row.trialEndsAt,
      currentPeriodStartedAt: row.currentPeriodStartedAt,
      currentPeriodEndsAt: row.currentPeriodEndsAt,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
      priceVersion: row.priceVersion,
      provider: row.provider,
      providerCustomerId: row.providerCustomerId,
      providerSubscriptionId: row.providerSubscriptionId,
      now: row.updatedAt,
    };
  }
}

/**
 * Add calendar months to a moment, in UTC.
 *
 * The day is kept when the target month has it and clamped to the last day
 * otherwise, so the 31st of January plus one month is the 28th or the 29th
 * of February, never a day of March.
 */
export function addUtcMonths(moment: Date, months: number): Date {
  const target = new Date(moment.getTime());
  const day = target.getUTCDate();

  target.setUTCDate(1);
  target.setUTCMonth(target.getUTCMonth() + months);

  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();

  target.setUTCDate(Math.min(day, lastDay));

  return target;
}

/**
 * The error of an invalid request of the subscription feature.
 *
 * The routes catch it and answer with a 400 before any data is read.
 */
export class SubscriptionRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SubscriptionRequestError";
  }
}

export { SubscriptionError, subscriptionErrors };
