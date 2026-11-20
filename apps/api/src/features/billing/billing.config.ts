import type {
  Entitlement,
  PlanPricing,
  SubscriptionFeature,
  SubscriptionPlan,
} from "@aivo/types";

/**
 * The plan catalogue of AIVO.
 *
 * The catalogue is the single source of truth of a paid access: the
 * entitlements and the prices live here and nowhere else. The clients read
 * them from `GET /billing/plans`, so a price is never hardcoded in a client.
 *
 * The prices are the Vietnam-first prices of the specification:
 *
 * - FREE: 0 VND
 * - PLUS: 79,000 VND a month, 790,000 VND a year
 * - PRO: 149,000 VND a month, 1,490,000 VND a year
 */

/** The number of days of the trial of AIVO. */
export const TRIAL_DAYS = 7;

/** The currency of the prices of AIVO. */
export const BILLING_CURRENCY = "VND" as const;

/**
 * The questions a user may ask the coach in a day, per plan.
 *
 * The coach is the most visible AI feature, so a paid plan has to feel the
 * difference: Free 3, Plus 20, Pro 50 a day (decision of 2026-11-19). Every
 * plan keeps a bound, so the cost of the chat stays predictable. The window
 * is the UTC day, like every billing window.
 */
export const COACH_QUESTIONS_PER_DAY = {
  FREE: 3,
  PLUS: 20,
  PRO: 50,
} as const;

/**
 * The food photos a user may store a day, per plan.
 *
 * The photo is the input of the recalculation of the nutrition and it is
 * shown in the reports and in the dish history, so it costs an inference and
 * an object of the bucket. The limit is the daily number of stored photos:
 * Free stores none (the scan still works, the photo is analysed and
 * dropped), Plus stores three, Pro stores five. The window is the UTC day,
 * like every billing window.
 */
export const FOOD_PHOTOS_PER_DAY = {
  FREE: 0,
  PLUS: 3,
  PRO: 5,
} as const;

/**
 * The entitlements of the Free plan.
 *
 * The Free plan is deliberately useful: the tracking, the basic analysis and
 * the basic weekly report stay available, only the AI is limited.
 */
const FREE_ENTITLEMENTS: Entitlement[] = [
  { feature: "AI_COACH", enabled: true, limit: COACH_QUESTIONS_PER_DAY.FREE, window: "DAILY" },
  { feature: "NUTRITION_SCAN", enabled: true, limit: 3, window: "WEEKLY" },
  { feature: "NUTRITION_REPORT", enabled: false, limit: null, window: "DAILY" },
  {
    feature: "MEAL_RECOMMENDATION",
    enabled: true,
    limit: 3,
    window: "WEEKLY",
  },
  { feature: "MEAL_PLAN", enabled: false, limit: null, window: "MONTHLY" },
  { feature: "MEAL_REPLACEMENT", enabled: false, limit: null, window: "MONTHLY" },
  { feature: "AI_SCHEDULE", enabled: true, limit: 1, window: "WEEKLY" },
  { feature: "ADAPTIVE_SCHEDULE", enabled: false, limit: null, window: "MONTHLY" },
  { feature: "ADVANCED_ANALYTICS", enabled: false, limit: null, window: "NONE" },
  { feature: "AI_WEEKLY_REPORT", enabled: false, limit: null, window: "MONTHLY" },
  { feature: "HEALTH_AI", enabled: true, limit: 10, window: "WEEKLY" },
  { feature: "AI_EXPLANATION", enabled: true, limit: 5, window: "WEEKLY" },
  { feature: "HISTORY_DAYS", enabled: true, limit: 7, window: "NONE" },
];

/**
 * The entitlements of the Plus plan.
 *
 * The plan is the main conversion: it adds the planning and the higher AI
 * limits. The expensive AI features never become unlimited.
 */
const PLUS_ENTITLEMENTS: Entitlement[] = [
  { feature: "AI_COACH", enabled: true, limit: COACH_QUESTIONS_PER_DAY.PLUS, window: "DAILY" },
  { feature: "NUTRITION_SCAN", enabled: true, limit: 50, window: "MONTHLY" },
  { feature: "NUTRITION_REPORT", enabled: true, limit: FOOD_PHOTOS_PER_DAY.PLUS, window: "DAILY" },
  {
    feature: "MEAL_RECOMMENDATION",
    enabled: true,
    limit: 100,
    window: "MONTHLY",
  },
  { feature: "MEAL_PLAN", enabled: true, limit: 4, window: "MONTHLY" },
  { feature: "MEAL_REPLACEMENT", enabled: true, limit: 20, window: "MONTHLY" },
  { feature: "AI_SCHEDULE", enabled: true, limit: 20, window: "MONTHLY" },
  { feature: "ADAPTIVE_SCHEDULE", enabled: true, limit: 20, window: "MONTHLY" },
  { feature: "ADVANCED_ANALYTICS", enabled: true, limit: null, window: "NONE" },
  { feature: "AI_WEEKLY_REPORT", enabled: true, limit: null, window: "MONTHLY" },
  { feature: "HEALTH_AI", enabled: true, limit: 100, window: "MONTHLY" },
  { feature: "AI_EXPLANATION", enabled: true, limit: null, window: "NONE" },
  { feature: "HISTORY_DAYS", enabled: true, limit: 365, window: "NONE" },
];

/**
 * The entitlements of the Pro plan.
 *
 * The plan feels unlimited to a normal user, but every expensive feature
 * keeps a bound, so the cost of a plan stays predictable.
 */
const PRO_ENTITLEMENTS: Entitlement[] = [
  { feature: "AI_COACH", enabled: true, limit: COACH_QUESTIONS_PER_DAY.PRO, window: "DAILY" },
  { feature: "NUTRITION_SCAN", enabled: true, limit: 200, window: "MONTHLY" },
  { feature: "NUTRITION_REPORT", enabled: true, limit: FOOD_PHOTOS_PER_DAY.PRO, window: "DAILY" },
  {
    feature: "MEAL_RECOMMENDATION",
    enabled: true,
    limit: 500,
    window: "MONTHLY",
  },
  { feature: "MEAL_PLAN", enabled: true, limit: 20, window: "MONTHLY" },
  { feature: "MEAL_REPLACEMENT", enabled: true, limit: 100, window: "MONTHLY" },
  { feature: "AI_SCHEDULE", enabled: true, limit: 100, window: "MONTHLY" },
  { feature: "ADAPTIVE_SCHEDULE", enabled: true, limit: 100, window: "MONTHLY" },
  { feature: "ADVANCED_ANALYTICS", enabled: true, limit: null, window: "NONE" },
  { feature: "AI_WEEKLY_REPORT", enabled: true, limit: null, window: "MONTHLY" },
  { feature: "HEALTH_AI", enabled: true, limit: 300, window: "MONTHLY" },
  { feature: "AI_EXPLANATION", enabled: true, limit: null, window: "NONE" },
  { feature: "HISTORY_DAYS", enabled: true, limit: null, window: "NONE" },
];

/** The catalogue of the plans, in the order the pricing page shows them. */
export const PLAN_CATALOGUE: readonly PlanPricing[] = [
  {
    plan: "FREE",
    priceVersion: "AIVO_FREE_V1",
    currency: BILLING_CURRENCY,
    monthlyPriceVnd: 0,
    annualPriceVnd: 0,
    trialDays: TRIAL_DAYS,
    entitlements: FREE_ENTITLEMENTS,
  },
  {
    plan: "PLUS",
    priceVersion: "AIVO_PLUS_V1",
    currency: BILLING_CURRENCY,
    monthlyPriceVnd: 79_000,
    annualPriceVnd: 790_000,
    trialDays: TRIAL_DAYS,
    entitlements: PLUS_ENTITLEMENTS,
  },
  {
    plan: "PRO",
    priceVersion: "AIVO_PRO_V1",
    currency: BILLING_CURRENCY,
    monthlyPriceVnd: 149_000,
    annualPriceVnd: 1_490_000,
    trialDays: TRIAL_DAYS,
    entitlements: PRO_ENTITLEMENTS,
  },
] as const;

/**
 * The plan the trial grants.
 *
 * The trial is a full Pro trial, so a user can judge the product they would
 * pay for.
 */
export const TRIAL_PLAN: SubscriptionPlan = "PRO";

/**
 * The features that are never paywalled.
 *
 * The safety of a user comes first: the emergency detection, the safety
 * warnings and the crisis routing always work, on every plan, whatever the
 * quota of the user is.
 */
export const SAFETY_FEATURES: readonly SubscriptionFeature[] = [
  "HEALTH_AI",
] as const;

/**
 * The configuration of the billing feature.
 */
export type BillingConfig = {
  /**
   * The number of days of the trial.
   *
   * The trial is a product decision, so it lives in the configuration and
   * never in a route or in a formula.
   */
  trialDays: number;
  /**
   * The plan the trial grants.
   */
  trialPlan: SubscriptionPlan;
  /** The timezone used when the client does not send one. */
  defaultTimeZone: string;
  /** The number of events of the subscription the history returns. */
  eventHistoryLimit: number;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: BillingConfig = {
  trialDays: TRIAL_DAYS,
  trialPlan: TRIAL_PLAN,
  defaultTimeZone: "Asia/Ho_Chi_Minh",
  eventHistoryLimit: 50,
};

/**
 * Read the billing configuration from the bindings of the Worker.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveBillingConfig(
  env: Record<string, unknown>,
): BillingConfig {
  const days = Number(env["BILLING_TRIAL_DAYS"]);
  const limit = Number(env["BILLING_EVENT_HISTORY_LIMIT"]);

  const timeZone =
    typeof env["BILLING_DEFAULT_TIMEZONE"] === "string" &&
    env["BILLING_DEFAULT_TIMEZONE"].trim().length > 0
      ? env["BILLING_DEFAULT_TIMEZONE"].trim()
      : DEFAULT_CONFIG.defaultTimeZone;

  return {
    trialDays:
      Number.isInteger(days) && days > 0 ? days : DEFAULT_CONFIG.trialDays,
    trialPlan: DEFAULT_CONFIG.trialPlan,
    defaultTimeZone: timeZone,
    eventHistoryLimit:
      Number.isInteger(limit) && limit > 0
        ? limit
        : DEFAULT_CONFIG.eventHistoryLimit,
  };
}

/**
 * The catalogue of a plan.
 *
 * @throws Error when the plan does not exist. The catalogue is a constant of
 * the server, so an unknown plan is a bug and not a client mistake.
 */
export function planOf(plan: SubscriptionPlan): PlanPricing {
  const found = PLAN_CATALOGUE.find((entry) => entry.plan === plan);

  if (!found) {
    throw new Error(`The plan "${plan}" does not exist in the catalogue.`);
  }

  return found;
}

/**
 * The name of a plan as the payment gateway and the bank statement show it.
 *
 * Plain ASCII on purpose: a bank transfer description drops the accents.
 */
export function planLabelOf(plan: SubscriptionPlan): string {
  return plan === "PRO" ? "AIVO Pro" : plan === "PLUS" ? "AIVO Plus" : "AIVO Free";
}

/**
 * The entitlements of a plan, keyed by feature.
 *
 * A feature that the catalogue does not mention is not available: the
 * entitlements are closed, so a new feature never becomes free by accident.
 */
export function entitlementsOf(plan: SubscriptionPlan): Entitlement[] {
  return planOf(plan).entitlements;
}

/**
 * The entitlement of a feature of a plan.
 *
 * @returns The entitlement, or `null` when the plan does not carry the
 * feature.
 */
export function entitlementOf(
  plan: SubscriptionPlan,
  feature: SubscriptionFeature,
): Entitlement | null {
  return (
    entitlementsOf(plan).find((entitlement) => entitlement.feature === feature) ??
    null
  );
}
