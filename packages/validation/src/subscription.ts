import { z } from "zod";

import type {
  Entitlement,
  FeatureUsage,
  PlanPricing,
  ReferralSummary,
  Subscription,
  SubscriptionBillingInterval,
  SubscriptionPlan,
  SubscriptionStatus,
  TrialState,
} from "@aivo/types";

/**
 * The shared subscription validation.
 *
 * The API validates its requests with these schemas and documents its
 * responses with them, so the document and the implementation always describe
 * the same payload.
 */

/** The plans a client may ask for. */
export const subscriptionPlanSchema = z.enum(["FREE", "PLUS", "PRO"]);

/** The billing intervals a client may ask for. */
export const subscriptionBillingIntervalSchema = z.enum([
  "MONTHLY",
  "ANNUAL",
]);

/** The status of a subscription. */
export const subscriptionStatusSchema = z.enum([
  "FREE",
  "TRIALING",
  "ACTIVE",
  "PAST_DUE",
  "CANCELED",
  "EXPIRED",
]);

/** The features that carry an entitlement. */
export const subscriptionFeatureSchema = z.enum([
  "AI_COACH",
  "NUTRITION_SCAN",
  "NUTRITION_REPORT",
  "MEAL_RECOMMENDATION",
  "MEAL_PLAN",
  "MEAL_REPLACEMENT",
  "AI_SCHEDULE",
  "ADAPTIVE_SCHEDULE",
  "ADVANCED_ANALYTICS",
  "AI_WEEKLY_REPORT",
  "HEALTH_AI",
  "AI_EXPLANATION",
  "HISTORY_DAYS",
]);

/** The window a quota is counted in. */
export const quotaWindowSchema = z.enum([
  "DAILY",
  "WEEKLY",
  "MONTHLY",
  "NONE",
]);

/** The access a plan gives to a feature. */
export const entitlementSchema: z.ZodType<Entitlement> = z.object({
  feature: subscriptionFeatureSchema,
  enabled: z.boolean(),
  limit: z.number().int().nonnegative().nullable(),
  window: quotaWindowSchema,
});

/** The subscription of a user. */
export const subscriptionSchema: z.ZodType<Subscription> = z.object({
  id: z.string(),
  userId: z.string(),
  plan: subscriptionPlanSchema,
  status: subscriptionStatusSchema,
  billingInterval: subscriptionBillingIntervalSchema.nullable(),
  trialStartedAt: z.string().nullable(),
  trialEndsAt: z.string().nullable(),
  currentPeriodStartedAt: z.string().nullable(),
  currentPeriodEndsAt: z.string().nullable(),
  cancelAtPeriodEnd: z.boolean(),
  provider: z.string().nullable(),
  providerCustomerId: z.string().nullable(),
  providerSubscriptionId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** The price of a plan. */
export const planPricingSchema: z.ZodType<PlanPricing> = z.object({
  plan: subscriptionPlanSchema,
  priceVersion: z.string(),
  currency: z.literal("VND"),
  monthlyPriceVnd: z.number().int().nonnegative(),
  annualPriceVnd: z.number().int().nonnegative(),
  trialDays: z.number().int().nonnegative(),
  entitlements: z.array(entitlementSchema),
});

/** The state of the trial of a user. */
export const trialStateSchema: z.ZodType<TrialState> = z.object({
  eligible: z.boolean(),
  active: z.boolean(),
  startedAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  daysRemaining: z.number().int().nonnegative().nullable(),
  trialDays: z.number().int().nonnegative(),
});

/** The usage of a feature in its current window. */
export const featureUsageSchema: z.ZodType<FeatureUsage> = z.object({
  feature: subscriptionFeatureSchema,
  window: quotaWindowSchema,
  used: z.number().int().nonnegative(),
  limit: z.number().int().nonnegative().nullable(),
  remaining: z.number().int().nonnegative().nullable(),
  resetsAt: z.string(),
});

/** The response of `GET /billing/plans`. */
export const plansResponseSchema = z.object({
  plans: z.array(planPricingSchema),
  checkoutAvailable: z.boolean(),
});

/** The response of `GET /billing/subscription`. */
export const subscriptionResponseSchema = z.object({
  subscription: subscriptionSchema.nullable(),
  effectivePlan: subscriptionPlanSchema,
  effectiveStatus: subscriptionStatusSchema,
  entitlements: z.array(entitlementSchema),
  trial: trialStateSchema,
});

/** The response of `GET /billing/entitlements`. */
export const entitlementsResponseSchema = z.object({
  plan: subscriptionPlanSchema,
  status: subscriptionStatusSchema,
  entitlements: z.array(entitlementSchema),
});

/** The response of `GET /billing/usage`. */
export const usageResponseSchema = z.object({
  usages: z.array(featureUsageSchema),
});

/** The response of `GET /billing/trial`. */
export const trialResponseSchema = z.object({
  trial: trialStateSchema,
});

/** The body of `POST /billing/checkout`. */
export const subscriptionCheckoutSchema = z.object({
  plan: subscriptionPlanSchema.refine((plan) => plan !== "FREE", {
    message: "The Free plan cannot be purchased.",
  }),
  billingInterval: subscriptionBillingIntervalSchema,
  /** The channel the purchase comes from. */
  channel: z.enum(["WEB", "IOS", "ANDROID"]).default("WEB"),
});

/** The response of `POST /billing/checkout`. */
export const checkoutResponseSchema = z.object({
  checkout: z.object({
    id: z.string(),
    url: z.string(),
    method: z.enum(["GET", "POST"]),
    fields: z.record(z.string(), z.string()),
    expiresAt: z.string(),
  }),
});

/** The body of `POST /billing/cancel`. */
export const subscriptionCancelSchema = z.object({
  /** The reason the user gave, when they gave one. */
  reason: z.string().trim().max(500).optional(),
});

/** The body of `POST /billing/resume`. */
export const subscriptionResumeSchema = z.object({
  plan: subscriptionPlanSchema.optional(),
  billingInterval: subscriptionBillingIntervalSchema.optional(),
});

/**
 * An invite code: eight letters and digits. The code is read in capitals, so
 * a code typed in lower case still matches.
 */
export const referralCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{8}$/, "An invite code has eight letters and digits.");

/** The body of `POST /billing/referral/redeem`. */
export const referralRedeemSchema = z.object({
  code: referralCodeSchema,
});

/** The response of `GET /billing/referral`. */
export const referralSummarySchema: z.ZodType<ReferralSummary> = z.object({
  code: z.string(),
  inviteeDays: z.number().int().nonnegative(),
  inviterDays: z.number().int().nonnegative(),
  maxRewards: z.number().int().nonnegative(),
  invited: z.number().int().nonnegative(),
  rewarded: z.number().int().nonnegative(),
  rewardedDays: z.number().int().nonnegative(),
  redeemed: z.boolean(),
  canRedeem: z.boolean(),
  redeemUntil: z.string().nullable(),
});

export type ReferralRedeemInput = z.infer<typeof referralRedeemSchema>;
export type SubscriptionCheckoutInput = z.infer<typeof subscriptionCheckoutSchema>;
export type SubscriptionCancelInput = z.infer<typeof subscriptionCancelSchema>;
export type SubscriptionResumeInput = z.infer<typeof subscriptionResumeSchema>;
