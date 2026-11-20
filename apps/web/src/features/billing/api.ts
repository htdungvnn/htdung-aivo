import type {
  CheckoutResponse,
  CheckoutSessionResponse,
  EntitlementsResponse,
  PlanListResponse,
  ReferralSummary,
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
 * Read the invite code and the referral program of the signed in user.
 */
export async function getReferral(): Promise<ReferralSummary> {
  const response = await fetch(`${API_BASE_URL}/billing/referral`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as ReferralSummary;
}

/**
 * Redeem the invite code of a friend.
 */
export async function redeemReferral(code: string): Promise<ReferralSummary> {
  const response = await fetch(`${API_BASE_URL}/billing/referral/redeem`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code }),
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return (await response.json()) as ReferralSummary;
}

/**
 * Start the checkout of a prepaid period of a plan.
 *
 * The API answers a signed form for the SePay gateway. While the gateway is
 * not configured it answers `BILLING_PROVIDER_UNAVAILABLE`.
 */
export async function startCheckout(
  plan: SubscriptionPlan,
  billingInterval: SubscriptionBillingInterval,
): Promise<CheckoutSessionResponse> {
  const response = await fetch(`${API_BASE_URL}/billing/checkout`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plan, billingInterval, channel: "WEB" }),
  });

  if (!response.ok) {
    throw await toBillingError(response);
  }

  return ((await response.json()) as CheckoutResponse).checkout;
}

/**
 * Send the browser to the payment page of a checkout.
 *
 * A signed SePay checkout is a form posted to the gateway: the form is
 * built with hidden fields and submitted, so the signature reaches SePay
 * exactly as the API produced it. The plan is granted by the server when
 * SePay confirms the payment, never by this page.
 */
export function goToCheckout(
  checkout: CheckoutSessionResponse,
  documentRef: Document = document,
): void {
  if (checkout.method === "GET") {
    documentRef.location.assign(checkout.url);

    return;
  }

  const form = documentRef.createElement("form");
  form.method = "POST";
  form.action = checkout.url;
  form.hidden = true;

  for (const [name, value] of Object.entries(checkout.fields)) {
    const input = documentRef.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }

  documentRef.body.appendChild(form);
  form.submit();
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
