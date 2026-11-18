import type { SubscriptionBillingInterval, SubscriptionPlan } from "@aivo/types";

import { subscriptionErrors } from "./billing.errors";

/**
 * The checkout of a plan at a payment provider.
 *
 * The adapter keeps the subscription independent of the processor: AIVO has
 * no payment provider configured in the MVP, and the Vietnam settlement of a
 * provider has to be validated before it is chosen. The subscription domain
 * never learns which processor is used.
 */
export type CheckoutRequest = {
  userId: string;
  plan: SubscriptionPlan;
  billingInterval: SubscriptionBillingInterval;
  /** The channel the purchase comes from. */
  channel: "WEB" | "IOS" | "ANDROID";
  /** The moment the checkout starts, as an ISO timestamp. */
  now: string;
};

/** The answer of a checkout. */
export type CheckoutSession = {
  /** The identifier of the session at the provider. */
  id: string;
  /** The url the user has to visit to pay. */
  url: string;
  /**
   * How the client reaches the url. `GET` is a plain redirect; `POST`
   * submits `fields` as a form, which is how a signed checkout of SePay
   * starts.
   */
  method: "GET" | "POST";
  /** The fields of the form, empty for a redirect. */
  fields: Record<string, string>;
  /** The moment the session expires, as an ISO timestamp. */
  expiresAt: string;
};

/**
 * The portal of a subscriber.
 *
 * The portal is where a user manages the payment method and the invoices of
 * a subscription.
 */
export type PortalSession = {
  id: string;
  url: string;
  expiresAt: string;
};

/**
 * The provider of the payments.
 *
 * A provider answers the checkout and the portal, and it reports the events
 * of a subscription through a webhook.
 */
export interface PaymentProviderAdapter {
  /** The name of the provider, stored with the subscription. */
  readonly name: string;

  /**
   * Start the checkout of a plan.
   *
   * @throws SubscriptionError when the provider cannot serve the checkout.
   */
  createCheckout(request: CheckoutRequest): Promise<CheckoutSession>;

  /**
   * Open the portal of a subscriber.
   *
   * @throws SubscriptionError when the provider cannot serve the portal.
   */
  createPortal(request: {
    userId: string;
    now: string;
  }): Promise<PortalSession>;

  /**
   * Restore the purchases of a user.
   *
   * @throws SubscriptionError when the provider cannot serve the restore.
   */
  restorePurchases(request: {
    userId: string;
    now: string;
  }): Promise<{ restored: number }>;
}

/**
 * The provider that is used when none is configured.
 *
 * The provider never pretends to charge a card: it reports that the purchase
 * is not available yet, so the client shows an honest message instead of a
 * broken checkout.
 */
export class UnavailablePaymentProvider implements PaymentProviderAdapter {
  readonly name = "unavailable";

  async createCheckout(_request: CheckoutRequest): Promise<CheckoutSession> {
    throw subscriptionErrors.providerUnavailable();
  }

  async createPortal(_request: {
    userId: string;
    now: string;
  }): Promise<PortalSession> {
    throw subscriptionErrors.providerUnavailable();
  }

  async restorePurchases(_request: {
    userId: string;
    now: string;
  }): Promise<{ restored: number }> {
    throw subscriptionErrors.providerUnavailable();
  }
}
