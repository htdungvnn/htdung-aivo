import type {
  Entitlement,
  EntitlementsResponse,
  FeatureUsage,
  QuotaWindow,
  SubscriptionFeature,
  SubscriptionPlan,
  SubscriptionStatus,
  TrialState,
} from "@aivo/types";
import {
  subscriptionFeatureKey,
  subscriptionPlanTaglineKey,
  type TranslationKey,
} from "@aivo/i18n";

/**
 * The presentation of the subscription.
 *
 * The server owns the subscription: the plan, the entitlements, the quotas
 * and the trial. This package only turns what the server decided into the
 * rows, the labels and the states the two clients render, so the Web app and
 * the Mobile app always tell the same story about the plan of the user.
 *
 * Nothing here decides whether a feature is available: that decision belongs
 * to the server, and a client that guesses it would let a user bypass a
 * paywall.
 */

/**
 * The name of a plan.
 *
 * A plan is a product name, so it is the same in both languages.
 */
export function planLabel(plan: SubscriptionPlan): string {
  switch (plan) {
    case "FREE":
      return "AIVO Free";
    case "PLUS":
      return "AIVO Plus";
    case "PRO":
      return "AIVO Pro";
  }
}

/**
 * The copy key of the tagline of a plan.
 */
export function planTaglineKey(plan: SubscriptionPlan): TranslationKey | null {
  return subscriptionPlanTaglineKey(plan);
}

/**
 * The price of a plan, in the currency of Vietnam.
 *
 * The price is written the way a Vietnamese price is read: a dot separates
 * the thousands.
 */
export function formatPrice(amountVnd: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amountVnd)}đ`;
}

/**
 * The copy key of the status of a subscription.
 */
export function statusKey(status: SubscriptionStatus): TranslationKey {
  switch (status) {
    case "FREE":
      return "subscription.status.free";
    case "TRIALING":
      return "subscription.status.trialing";
    case "ACTIVE":
      return "subscription.status.active";
    case "PAST_DUE":
      return "subscription.status.past_due";
    case "CANCELED":
      return "subscription.status.canceled";
    case "EXPIRED":
      return "subscription.status.expired";
  }
}

/**
 * The state of the trial of a user, as the clients show it.
 *
 * The four states are the four things a user can be told: the trial runs, the
 * trial is available, the trial is over, or the trial never started because
 * the onboarding is not finished.
 */
export type TrialPresentation = {
  /** The state itself. */
  state: "active" | "available" | "expired" | "unavailable";
  /** The number of days that are left, when the state carries one. */
  daysRemaining: number | null;
  /** The copy key of the sentence of the state. */
  messageKey: TranslationKey;
};

/**
 * Read the state of the trial.
 *
 * A trial that runs comes first, then a trial that may still start, then a
 * trial that is over. A user whose onboarding is not finished has no trial
 * yet, so the state says so instead of promising one.
 */
export function trialPresentation(trial: TrialState | null): TrialPresentation {
  if (!trial) {
    return {
      state: "unavailable",
      daysRemaining: null,
      messageKey: "subscription.trial.startsAfterOnboarding",
    };
  }

  if (trial.active) {
    return {
      state: "active",
      daysRemaining: trial.daysRemaining,
      messageKey: "subscription.trial.active",
    };
  }

  if (trial.eligible) {
    return {
      state: "available",
      daysRemaining: trial.trialDays,
      messageKey: "subscription.trial.available",
    };
  }

  return {
    state: "expired",
    daysRemaining: null,
    messageKey: "subscription.trial.expired",
  };
}

/**
 * One row of the entitlement matrix.
 *
 * The row describes what the plan of the user allows for one feature.
 */
export type EntitlementRow = {
  /** The feature the row describes. */
  feature: SubscriptionFeature;
  /**
   * The copy key of the name of the feature.
   *
   * The key is `null` for a feature the dictionary does not mention yet, so
   * the client falls back to the name of the feature instead of showing a
   * missing translation.
   */
  labelKey: TranslationKey | null;
  /** True when the plan carries the feature. */
  enabled: boolean;
  /** The number of operations the plan allows in its window. */
  limit: number | null;
  /** The window the quota is counted in. */
  window: QuotaWindow;
};

/**
 * The rows of the entitlement matrix.
 *
 * The rows follow the order of the entitlements the server sent, so the two
 * clients show the matrix in the order of the catalogue of the server.
 */
export function entitlementRows(
  entitlements: readonly Entitlement[],
): EntitlementRow[] {
  return entitlements.map((entitlement) => ({
    feature: entitlement.feature,
    labelKey: subscriptionFeatureKey(entitlement.feature),
    enabled: entitlement.enabled,
    limit: entitlement.limit,
    window: entitlement.window,
  }));
}

/**
 * The copy of the limit of an entitlement: a key of the dictionary and the
 * values it needs.
 */
export type EntitlementLimitCopy = {
  key: TranslationKey;
  values?: { count: number };
};

/**
 * The sentence of the limit of an entitlement, such as "10 / tuần".
 *
 * The limit and the window come from the server; this only chooses the
 * words. The history has no window: it is a number of days, so "7 / day"
 * would read as seven uses a day.
 */
export function entitlementLimitCopy(
  row: Pick<EntitlementRow, "feature" | "enabled" | "limit" | "window">,
): EntitlementLimitCopy {
  if (!row.enabled) {
    return { key: "subscription.entitlements.locked" };
  }

  if (row.limit === null) {
    return { key: "subscription.entitlements.unlimited" };
  }

  const values = { count: row.limit };

  if (row.feature === "HISTORY_DAYS") {
    return { key: "subscription.entitlements.historyDays", values };
  }

  switch (row.window) {
    case "MONTHLY":
      return { key: "subscription.entitlements.perMonth", values };
    case "WEEKLY":
      return { key: "subscription.entitlements.perWeek", values };
    case "DAILY":
      return { key: "subscription.entitlements.perDay", values };
    case "NONE":
      return { key: "subscription.entitlements.total", values };
  }
}

/**
 * The features a pricing card compares, in the order of the card.
 *
 * The list is the choice of what to show; every value of a row still comes
 * from the catalogue of the server. The safety of the user (`HEALTH_AI`) is
 * never paywalled, so it is never presented as something a plan buys.
 *
 * `AI_WEEKLY_REPORT` is the **full** weekly report: the Free plan keeps a
 * basic report, and the row says so, so the user reads what the paid plan
 * adds before the upgrade is offered.
 */
export const PRICING_FEATURES: readonly SubscriptionFeature[] = [
  "AI_COACH",
  "NUTRITION_SCAN",
  "NUTRITION_REPORT",
  "MEAL_RECOMMENDATION",
  "MEAL_PLAN",
  "ADVANCED_ANALYTICS",
  "AI_WEEKLY_REPORT",
  "HISTORY_DAYS",
] as const;

/**
 * The rows of a pricing card: the entitlements of a plan for the features of
 * `PRICING_FEATURES`, in that order. A feature the plan does not list is left
 * out instead of being guessed.
 */
export function pricingRows(
  entitlements: readonly Entitlement[],
): EntitlementRow[] {
  const rows = entitlementRows(entitlements);

  return PRICING_FEATURES.flatMap((feature) => {
    const row = rows.find((candidate) => candidate.feature === feature);

    return row ? [row] : [];
  });
}

/**
 * The features the plan of the user does not carry.
 *
 * These are the features a paywall has to name: the user has to know what
 * an upgrade unlocks before it is offered.
 */
export function lockedFeatures(
  entitlements: readonly Entitlement[],
): SubscriptionFeature[] {
  return entitlements
    .filter((entitlement) => !entitlement.enabled)
    .map((entitlement) => entitlement.feature);
}

/**
 * The features the plan of the user carries.
 */
export function unlockedFeatures(
  entitlements: readonly Entitlement[],
): SubscriptionFeature[] {
  return entitlements
    .filter((entitlement) => entitlement.enabled)
    .map((entitlement) => entitlement.feature);
}

/**
 * True when the plan of the user carries a feature.
 *
 * The answer comes from the entitlements the server sent, never from the
 * name of the plan: the matrix of the server is the only truth.
 */
export function allowsFeature(
  entitlements: readonly Entitlement[],
  feature: SubscriptionFeature,
): boolean {
  return entitlements.some(
    (entitlement) =>
      entitlement.feature === feature && entitlement.enabled,
  );
}

/**
 * One row of the usage of the current window.
 */
export type UsageRow = {
  /** The feature the row describes. */
  feature: SubscriptionFeature;
  /**
   * The copy key of the name of the feature.
   *
   * The key is `null` for a feature the dictionary does not mention yet, so
   * the client falls back to the name of the feature instead of showing a
   * missing translation.
   */
  labelKey: TranslationKey | null;
  /** The number of operations the user already consumed. */
  used: number;
  /** The number of operations the plan allows, when it has a quota. */
  limit: number | null;
  /** The number of operations the user may still run. */
  remaining: number | null;
  /**
   * The share of the quota that is consumed, between 0 and 1.
   *
   * A feature without a quota has no ratio, so it is rendered as a bar that
   * is not filled.
   */
  ratio: number | null;
  /** The moment the quota is reset. */
  resetsAt: string;
};

/**
 * The rows of the usage.
 *
 * A feature without a quota is not a metered feature: it is left out of the
 * list, because a usage without a limit says nothing.
 */
export function usageRows(usages: readonly FeatureUsage[]): UsageRow[] {
  return usages
    .filter((usage) => usage.limit !== null)
    .map((usage) => {
      const limit = usage.limit ?? 0;

      return {
        feature: usage.feature,
        labelKey: subscriptionFeatureKey(usage.feature),
        used: usage.used,
        limit: usage.limit,
        remaining: Math.max(0, limit - usage.used),
        ratio: limit === 0 ? 1 : Math.min(1, usage.used / limit),
        resetsAt: usage.resetsAt,
      };
    });
}

/**
 * The reason a paywall is shown.
 *
 * The two codes of the API are the contract of the paywall: the plan does
 * not carry the feature, or the quota of the period is exhausted. A client
 * never builds the prompt from the message of the server.
 */
export type PaywallReason = "featureLocked" | "quotaExceeded";

/**
 * Read the reason of a paywall from an error code.
 *
 * @returns The reason, or `null` when the code is not a paywall code and the
 * screen has to show a generic failure instead.
 */
export function paywallReason(code: string | null | undefined): PaywallReason | null {
  if (code === "BILLING_FEATURE_LOCKED") {
    return "featureLocked";
  }

  if (code === "BILLING_QUOTA_EXCEEDED") {
    return "quotaExceeded";
  }

  return null;
}

/**
 * The copy key of the sentence of a paywall.
 */
export function paywallMessageKey(reason: PaywallReason): TranslationKey {
  switch (reason) {
    case "featureLocked":
      return "subscription.error.featureLocked";
    case "quotaExceeded":
      return "subscription.error.quotaExceeded";
  }
}

/**
 * The summary of the subscription of a user.
 *
 * The summary is what the screen shows at the top: the plan, the status of
 * that plan and the state of the trial.
 */
export type SubscriptionSummary = {
  /** The plan the user has right now. */
  plan: SubscriptionPlan;
  /** The name of the plan. */
  planName: string;
  /** The copy key of the tagline of the plan. */
  taglineKey: TranslationKey | null;
  /** The status of the subscription. */
  status: SubscriptionStatus;
  /** The copy key of the status. */
  statusKey: TranslationKey;
  /** The state of the trial. */
  trial: TrialPresentation;
};

/**
 * Read the summary of a subscription.
 */
export function subscriptionSummary(
  response: {
    effectivePlan: SubscriptionPlan;
    effectiveStatus: SubscriptionStatus;
    trial: TrialState;
  } | null,
): SubscriptionSummary | null {
  if (!response) {
    return null;
  }

  return {
    plan: response.effectivePlan,
    planName: planLabel(response.effectivePlan),
    taglineKey: planTaglineKey(response.effectivePlan),
    status: response.effectiveStatus,
    statusKey: statusKey(response.effectiveStatus),
    trial: trialPresentation(response.trial),
  };
}

/**
 * The entitlements of a user, as the clients read them.
 *
 * The answer of `GET /billing/entitlements` and the entitlements carried by
 * `GET /billing/subscription` have the same shape, so both go through this
 * helper and the two clients never disagree about the plan of the user.
 */
export function entitlementsOf(
  response: EntitlementsResponse | { entitlements: Entitlement[] },
): Entitlement[] {
  return response.entitlements;
}
