import type {
  EntitlementsResponse,
  PlanListResponse,
  ReferralSummary,
  SubscriptionResponse,
  TrialState,
  UsageResponse,
} from "@aivo/types";

import { boundedFetch } from "@/features/api/bounded-fetch";

/**
 * The subscription client for the AIVO API.
 *
 * The mobile app never decides whether a feature is available and never
 * prices a plan: the catalogue, the entitlements and the usage come from the
 * server, so the mobile app and the web app always show the same thing.
 *
 * Every call carries a deadline, so the screen of the plan never waits for
 * ever when the network of the device stalls.
 */

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class BillingApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "BillingApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toBillingApiError(response: Response): Promise<BillingApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new BillingApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new BillingApiError(
    "BILLING_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * Read the catalogue of the plans.
 *
 * The catalogue is public: the pricing screen is built from it, so a price is
 * never hardcoded in the app.
 */
export async function getBillingPlans(): Promise<PlanListResponse> {
  const response = await boundedFetch("/billing/plans");

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as PlanListResponse;
}

/**
 * Read the subscription of the signed in user.
 */
export async function getSubscription(
  token: string,
): Promise<SubscriptionResponse> {
  const response = await boundedFetch("/billing/subscription", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Read the entitlements of the signed in user.
 */
export async function getEntitlements(
  token: string,
): Promise<EntitlementsResponse> {
  const response = await boundedFetch("/billing/entitlements", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as EntitlementsResponse;
}

/**
 * Read the usage of the signed in user.
 */
export async function getUsage(token: string): Promise<UsageResponse> {
  const response = await boundedFetch("/billing/usage", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as UsageResponse;
}

/**
 * Read the state of the trial of the signed in user.
 */
export async function getTrial(token: string): Promise<TrialState> {
  const response = await boundedFetch("/billing/trial", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  const body = (await response.json()) as { trial: TrialState };

  return body.trial;
}

/**
 * Read the invite code and the referral program of the signed in user.
 */
export async function getReferral(token: string): Promise<ReferralSummary> {
  const response = await boundedFetch("/billing/referral", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as ReferralSummary;
}

/**
 * Redeem the invite code of a friend.
 */
export async function redeemReferral(
  token: string,
  code: string,
): Promise<ReferralSummary> {
  const response = await boundedFetch("/billing/referral/redeem", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ code }),
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as ReferralSummary;
}

/**
 * Cancel the subscription at the end of the paid period.
 */
export async function cancelSubscription(
  token: string,
): Promise<SubscriptionResponse> {
  const response = await boundedFetch("/billing/cancel", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Resume the subscription of the user.
 */
export async function resumeSubscription(
  token: string,
): Promise<SubscriptionResponse> {
  const response = await boundedFetch("/billing/resume", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}
