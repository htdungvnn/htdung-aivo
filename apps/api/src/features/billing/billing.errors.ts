import type { SubscriptionErrorCode } from "@aivo/types";

/**
 * The error of the subscription feature.
 *
 * The code is public and stable, so the client can build the paywall on it:
 * a `BILLING_FEATURE_LOCKED` and a `BILLING_QUOTA_EXCEEDED` always mean that
 * the user has to upgrade. The message is never an internal detail.
 */
export class SubscriptionError extends Error {
  readonly code: SubscriptionErrorCode;
  readonly status: number;

  constructor(code: SubscriptionErrorCode, message: string, status: number) {
    super(message);
    this.name = "SubscriptionError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The errors of the subscription feature.
 *
 * Every error is created through a factory, so the status of an error is
 * never decided at the call site.
 */
export const subscriptionErrors = {
  invalidRequest(message: string): SubscriptionError {
    return new SubscriptionError("INVALID_REQUEST", message, 400);
  },
  subscriptionNotFound(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_SUBSCRIPTION_NOT_FOUND",
      "This subscription does not exist.",
      404,
    );
  },
  planNotFound(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_PLAN_NOT_FOUND",
      "This plan does not exist.",
      404,
    );
  },
  /**
   * The feature is not part of the plan of the user.
   *
   * The message never mentions a price: the client builds the paywall from
   * the catalogue of the plans.
   */
  featureLocked(feature: string): SubscriptionError {
    return new SubscriptionError(
      "BILLING_FEATURE_LOCKED",
      `This feature needs a plan of AIVO. The feature "${feature}" is not part of your plan.`,
      403,
    );
  },
  /**
   * The quota of the user in its window is exhausted.
   */
  quotaExceeded(feature: string): SubscriptionError {
    return new SubscriptionError(
      "BILLING_QUOTA_EXCEEDED",
      `You reached the limit of the feature "${feature}" for this period.`,
      402,
    );
  },
  /**
   * No payment provider is configured.
   *
   * The endpoint never pretends to charge a card: it says that the purchase
   * is not available yet.
   */
  providerUnavailable(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_PROVIDER_UNAVAILABLE",
      "The purchase of a plan is not available yet. Your data is safe.",
      501,
    );
  },
  trialAlreadyUsed(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_TRIAL_ALREADY_USED",
      "You already used your trial of AIVO Pro.",
      409,
    );
  },
  nothingToCancel(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_NOTHING_TO_CANCEL",
      "There is no subscription to cancel.",
      409,
    );
  },
  referralCodeInvalid(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_REFERRAL_CODE_INVALID",
      "This invite code does not exist.",
      404,
    );
  },
  referralSelf(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_REFERRAL_SELF",
      "You cannot redeem your own invite code.",
      409,
    );
  },
  referralAlreadyRedeemed(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_REFERRAL_ALREADY_REDEEMED",
      "You already redeemed an invite code.",
      409,
    );
  },
  /**
   * The user cannot redeem a code: their trial was not granted by AIVO, or
   * the window after its start is over.
   */
  referralNotEligible(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_REFERRAL_NOT_ELIGIBLE",
      "This account cannot redeem an invite code.",
      409,
    );
  },
  internal(): SubscriptionError {
    return new SubscriptionError(
      "BILLING_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  },
};
