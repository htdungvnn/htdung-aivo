import type {
  EntitlementsResponse,
  PlanListResponse,
  SubscriptionBillingInterval,
  SubscriptionPlan,
  SubscriptionResponse,
  TrialState,
  UsageResponse,
} from "@aivo/types";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The subscription client for the AIVO API.
 *
 * The mobile app never decides whether a feature is available and never
 * prices a plan: the catalogue, the entitlements and the usage come from the
 * server, so the mobile app and the web app always show the same thing.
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
 * The catalogue is public: the pricing screen is built from it, so a price
 * is never hardcoded in the app.
 */
export async function getBillingPlans(): Promise<PlanListResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/plans`);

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
  const response = await fetch(`${API_BASE_URL}/billing/subscription`, {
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
  const response = await fetch(`${API_BASE_URL}/billing/entitlements`, {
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
  const response = await fetch(`${API_BASE_URL}/billing/usage`, {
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
  const response = await fetch(`${API_BASE_URL}/billing/trial`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  const body = (await response.json()) as { trial: TrialState };

  return body.trial;
}

/**
 * Start the checkout of a plan.
 *
 * AIVO has no payment provider configured yet, so the API answers with
 * `BILLING_PROVIDER_UNAVAILABLE` until the merchant account exists.
 */
export async function startCheckout(
  token: string,
  plan: SubscriptionPlan,
  billingInterval: SubscriptionBillingInterval,
): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/checkout`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ plan, billingInterval, channel: "MOBILE" }),
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Cancel the subscription at the end of the paid period.
 */
export async function cancelSubscription(
  token: string,
): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/cancel`, {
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
  const response = await fetch(`${API_BASE_URL}/billing/resume`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Open the portal where the subscriber manages the payment.
 */
export async function openPortal(
  token: string,
): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/portal`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Restore the purchases of the user.
 */
export async function restorePurchases(
  token: string,
): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/restore`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toBillingApiError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}
