import type {
  EntitlementsResponse,
  PlanListResponse,
  SubscriptionBillingInterval,
  SubscriptionPlan,
  SubscriptionResponse,
  TrialState,
  UsageResponse,
} from "@aivo/types";

import { API_BASE_URL, toApiError } from "@/src/lib/api";

/**
 * The subscription client for the AIVO API.
 *
 * The web app is a UI only: it never decides whether a feature is available
 * and never prices a plan. The catalogue, the entitlements and the usage come
 * from the server, so the web and the mobile app always show the same thing.
 */

/**
 * Map a failed response onto a typed error.
 */
async function toBillingError(response: Response): Promise<Error> {
  return toApiError(response, "BILLING_INTERNAL_ERROR");
}

/**
 * Read the catalogue of the plans.
 *
 * The catalogue is public: the pricing page is built from it, so a price is
 * never hardcoded in the client.
 */
export async function getBillingPlans(): Promise<PlanListResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/plans`);

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as PlanListResponse;
}

/**
 * Read the subscription of the signed in user.
 */
export async function getSubscription(): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/subscription`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Read the entitlements of the signed in user.
 */
export async function getEntitlements(): Promise<EntitlementsResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/entitlements`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as EntitlementsResponse;
}

/**
 * Read the usage of the signed in user.
 */
export async function getUsage(): Promise<UsageResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/usage`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as UsageResponse;
}

/**
 * Read the state of the trial of the signed in user.
 */
export async function getTrial(): Promise<TrialState> {
  const response = await fetch(`${API_BASE_URL}/billing/trial`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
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
  plan: SubscriptionPlan,
  billingInterval: SubscriptionBillingInterval,
): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/checkout`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plan, billingInterval, channel: "WEB" }),
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Open the portal of the subscriber.
 */
export async function openPortal(): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/portal`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Cancel the subscription at the end of the paid period.
 */
export async function cancelSubscription(): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/cancel`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Resume the subscription of the user.
 */
export async function resumeSubscription(): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/resume`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}

/**
 * Restore the purchases of the user.
 */
export async function restorePurchases(): Promise<SubscriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/restore`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as SubscriptionResponse;
}
