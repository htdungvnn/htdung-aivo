/**
 * Shared subscription contracts for AIVO.
 *
 * The subscription is owned by the API: the clients never decide whether a
 * feature is available, they only read the entitlements the server resolved.
 * These types are the stable vocabulary of that contract.
 */

/**
 * The plans of AIVO.
 *
 * The list is closed on purpose: a fourth plan would dilute the offer and
 * every plan needs its own entitlement matrix.
 */
export type SubscriptionPlan = "FREE" | "PLUS" | "PRO";

/**
 * The lifecycle of a subscription.
 *
 * `TRIALING` is the 7-day Pro trial that starts after the onboarding. A user
 * without a subscription is `FREE`, which is the state the server falls back
 * to when a trial or a paid period ends.
 */
export type SubscriptionStatus =
  | "FREE"
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELED"
  | "EXPIRED";

/** How often a paid plan is renewed. */
export type SubscriptionBillingInterval = "MONTHLY" | "ANNUAL";

/**
 * The features that carry an entitlement.
 *
 * The list covers every paid capability of the matrix of the specification.
 * A feature that is not paid never appears here: the safety features stay
 * available on every plan.
 */
export type SubscriptionFeature =
  | "AI_COACH"
  | "NUTRITION_SCAN"
  | "NUTRITION_REPORT"
  | "MEAL_RECOMMENDATION"
  | "MEAL_PLAN"
  | "MEAL_REPLACEMENT"
  | "AI_SCHEDULE"
  | "ADAPTIVE_SCHEDULE"
  | "ADVANCED_ANALYTICS"
  | "AI_WEEKLY_REPORT"
  | "HEALTH_AI"
  | "AI_EXPLANATION"
  | "HISTORY_DAYS";

/**
 * The window a quota is counted in.
 *
 * A week starts on a Monday and a month is a calendar month. The window is
 * owned by the server, so two clients never count a quota differently.
 */
export type QuotaWindow = "DAILY" | "WEEKLY" | "MONTHLY" | "NONE";

/**
 * The access a plan gives to a feature.
 *
 * `limit` is the number of operations the plan allows in its window. A
 * `null` limit means the feature is enabled without a user-facing quota, and
 * a disabled feature never runs.
 */
export type Entitlement = {
  feature: SubscriptionFeature;
  enabled: boolean;
  limit: number | null;
  window: QuotaWindow;
};

/** The subscription of a user, as the API stores it. */
export type Subscription = {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  billingInterval: SubscriptionBillingInterval | null;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStartedAt: string | null;
  currentPeriodEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  provider: string | null;
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
  createdAt: string;
  updatedAt: string;
};

/** The price of a plan, with the version the price belongs to. */
export type PlanPricing = {
  plan: SubscriptionPlan;
  /**
   * The version of the price.
   *
   * The version is stored with the subscription, so a price change never
   * rewrites the price an existing subscriber agreed on.
   */
  priceVersion: string;
  currency: "VND";
  monthlyPriceVnd: number;
  annualPriceVnd: number;
  /** The number of days of the trial of the plan. */
  trialDays: number;
  entitlements: Entitlement[];
};

/** The response of `GET /billing/plans`. */
export type PlanListResponse = {
  plans: PlanPricing[];
  /** True when a real payment provider is configured: a checkout can succeed. */
  checkoutAvailable: boolean;
};

/** The state of the trial of a user. */
export type TrialState = {
  /** True when the user may still start a trial. */
  eligible: boolean;
  /** True when the trial of the user is running. */
  active: boolean;
  startedAt: string | null;
  endsAt: string | null;
  /** The number of days of the trial that are left. */
  daysRemaining: number | null;
  /** The length of a trial, in days. */
  trialDays: number;
};

/**
 * The response of `GET /billing/subscription`.
 *
 * The effective plan is the plan the user has right now, which is the trial
 * while it runs and the paid plan afterwards. It is never guessed by the
 * client.
 */
export type SubscriptionResponse = {
  subscription: Subscription | null;
  effectivePlan: SubscriptionPlan;
  effectiveStatus: SubscriptionStatus;
  entitlements: Entitlement[];
  trial: TrialState;
};

/** The response of `GET /billing/entitlements`. */
export type EntitlementsResponse = {
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  entitlements: Entitlement[];
};

/** The usage of a feature in its current window. */
export type FeatureUsage = {
  feature: SubscriptionFeature;
  window: QuotaWindow;
  /** The number of operations the user already consumed. */
  used: number;
  /** The number of operations the plan allows. */
  limit: number | null;
  /** The number of operations the user may still run. */
  remaining: number | null;
  /** The moment the window resets. */
  resetsAt: string;
};

/** The response of `GET /billing/usage`. */
export type UsageResponse = {
  usages: FeatureUsage[];
};

/**
 * The checkout of a plan, as the client starts it.
 *
 * `POST` means the client submits `fields` as a form to `url` (the signed
 * checkout of SePay); `GET` means a plain redirect to `url`.
 */
export type CheckoutSessionResponse = {
  /** The invoice number of the order. */
  id: string;
  url: string;
  method: "GET" | "POST";
  fields: Record<string, string>;
  expiresAt: string;
};

/** The response of `POST /billing/checkout`. */
export type CheckoutResponse = {
  checkout: CheckoutSessionResponse;
};

/**
 * Stable, public subscription error codes.
 *
 * The codes are the contract the paywall of the clients is built on: a
 * `BILLING_FEATURE_LOCKED` or a `BILLING_QUOTA_EXCEEDED` always means that
 * the user has to upgrade.
 */
export type SubscriptionErrorCode =
  | "INVALID_REQUEST"
  | "BILLING_SUBSCRIPTION_NOT_FOUND"
  | "BILLING_PLAN_NOT_FOUND"
  | "BILLING_FEATURE_LOCKED"
  | "BILLING_QUOTA_EXCEEDED"
  | "BILLING_PROVIDER_UNAVAILABLE"
  | "BILLING_TRIAL_ALREADY_USED"
  | "BILLING_NOTHING_TO_CANCEL"
  | "BILLING_REFERRAL_CODE_INVALID"
  | "BILLING_REFERRAL_SELF"
  | "BILLING_REFERRAL_ALREADY_REDEEMED"
  | "BILLING_REFERRAL_NOT_ELIGIBLE"
  | "BILLING_INTERNAL_ERROR";

/**
 * The response of `GET /billing/referral` and `POST /billing/referral/redeem`.
 *
 * Every number is decided by the server: the client shows the rules it
 * reads, never rules of its own.
 */
export type ReferralSummary = {
  /** The invite code of the user. */
  code: string;
  /** The days of the trial a friend gets when they redeem the code. */
  inviteeDays: number;
  /** The days of access the user gets for each friend who redeems it. */
  inviterDays: number;
  /** The largest number of rewarded friends. */
  maxRewards: number;
  /** The friends who redeemed the code of the user. */
  invited: number;
  /** The friends who earned the user a reward. */
  rewarded: number;
  /** The days of access the user earned. */
  rewardedDays: number;
  /** True when the user already redeemed the code of a friend. */
  redeemed: boolean;
  /** True when the user may still redeem the code of a friend. */
  canRedeem: boolean;
  /** The last moment the user may redeem a code, when they have a trial. */
  redeemUntil: string | null;
};
