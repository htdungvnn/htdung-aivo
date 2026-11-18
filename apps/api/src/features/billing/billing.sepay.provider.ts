import type { BillingOrderRow, SubscriptionRepository } from "../../db/types";
import { generateToken, timingSafeEqual } from "../auth/crypto";

import { planLabelOf, planOf } from "./billing.config";
import { subscriptionErrors } from "./billing.errors";
import type {
  CheckoutRequest,
  CheckoutSession,
  PaymentProviderAdapter,
  PortalSession,
} from "./billing.provider";
import { SEPAY_PROVIDER, type BillingService } from "./billing.service";
import {
  buildSePayCheckoutFields,
  parseSePayNotification,
  sepayCheckoutUrl,
  type SePayConfig,
} from "./sepay";

/** How long a checkout form stays valid. */
const CHECKOUT_TTL_MS = 30 * 60_000;

/**
 * A number the gateway knows the order by.
 *
 * Upper case letters and digits only, with a date prefix so an operator
 * reads the day of an order in the dashboard of SePay.
 */
function invoiceNumber(now: Date): string {
  const day = now.toISOString().slice(0, 10).replaceAll("-", "");
  const random = generateToken(9).replace(/[^A-Za-z0-9]/g, "").toUpperCase();

  return `AIVO${day}${random.slice(0, 10)}`;
}

/**
 * The SePay provider of the payments.
 *
 * The purchase is a prepaid period on the web. The stores require their own
 * in-app purchase for a digital subscription sold in an iOS or an Android
 * app, so the checkout refuses those channels.
 */
export class SePayPaymentProvider implements PaymentProviderAdapter {
  readonly name = SEPAY_PROVIDER;

  constructor(
    private readonly config: SePayConfig,
    private readonly repository: SubscriptionRepository,
    private readonly now: () => Date,
  ) {}

  async createCheckout(request: CheckoutRequest): Promise<CheckoutSession> {
    if (request.channel !== "WEB") {
      throw subscriptionErrors.providerUnavailable();
    }

    if (request.plan === "FREE") {
      throw subscriptionErrors.planNotFound();
    }

    const plan = planOf(request.plan);
    const annual = request.billingInterval === "ANNUAL";
    const amountVnd = annual ? plan.annualPriceVnd : plan.monthlyPriceVnd;
    const now = this.now();
    const nowIso = now.toISOString();
    const invoice = invoiceNumber(now);

    const order: BillingOrderRow = {
      id: generateToken(16),
      userId: request.userId,
      invoiceNumber: invoice,
      provider: SEPAY_PROVIDER,
      plan: request.plan,
      billingInterval: request.billingInterval,
      amountVnd,
      priceVersion: plan.priceVersion,
      channel: request.channel,
      status: "PENDING",
      providerTransactionId: null,
      paidAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await this.repository.createOrder(order);

    // The description is shown by the gateway and by the bank: plain ASCII,
    // without any personal data.
    const fields = await buildSePayCheckoutFields(this.config, {
      invoiceNumber: invoice,
      amountVnd,
      description: `${planLabelOf(request.plan)} ${annual ? "12 thang" : "1 thang"} ${invoice}`,
    });

    return {
      id: invoice,
      url: sepayCheckoutUrl(this.config.environment),
      method: "POST",
      fields,
      expiresAt: new Date(now.getTime() + CHECKOUT_TTL_MS).toISOString(),
    };
  }

  async createPortal(_request: {
    userId: string;
    now: string;
  }): Promise<PortalSession> {
    // A prepaid plan has no stored card and no portal.
    throw subscriptionErrors.providerUnavailable();
  }

  async restorePurchases(_request: {
    userId: string;
    now: string;
  }): Promise<{ restored: number }> {
    // A web purchase is attached to the account on the server: there is
    // nothing to restore on a device.
    return { restored: 0 };
  }
}

/** The answer of the IPN endpoint. */
export type SePayIpnResult = {
  status: 200 | 401 | 400;
  body: Record<string, unknown>;
};

/**
 * Handle an IPN of SePay.
 *
 * The notification is authenticated by the `X-Secret-Key` header. A paid
 * order is applied once: the order moves from `PENDING` to `PAID` with a
 * conditional statement, and the subscription remembers the invoice it
 * applied. A notification that cannot be applied (unknown order, wrong
 * amount) is acknowledged with a 200, so SePay stops retrying, and is
 * recorded for an operator.
 *
 * An unexpected failure is thrown, so the route answers a 500 and SePay
 * retries the notification later.
 */
export async function handleSePayIpn(input: {
  secretHeader: string | null;
  body: unknown;
  config: SePayConfig | null;
  repository: SubscriptionRepository;
  billing: BillingService;
  now: () => Date;
}): Promise<SePayIpnResult> {
  const expected = input.config?.ipnSecretKey ?? null;

  if (
    !expected ||
    !input.secretHeader ||
    !timingSafeEqual(input.secretHeader, expected)
  ) {
    return { status: 401, body: { success: false } };
  }

  const notification = parseSePayNotification(input.body);

  if (!notification) {
    return { status: 400, body: { success: false } };
  }

  const order = await input.repository.findOrderByInvoice(
    notification.invoiceNumber,
  );

  if (!order || order.provider !== SEPAY_PROVIDER) {
    // Not an order of AIVO: acknowledged, never applied.
    return { status: 200, body: { success: true } };
  }

  const nowIso = input.now().toISOString();

  if (notification.type !== "ORDER_PAID") {
    await input.repository.saveEvent({
      id: generateToken(16),
      userId: order.userId,
      type: `SEPAY_${notification.type}`.slice(0, 64),
      provider: SEPAY_PROVIDER,
      providerEventId: `${notification.type}:${notification.transactionId ?? order.invoiceNumber}`,
      plan: order.plan,
      status: null,
      payload: { invoiceNumber: order.invoiceNumber },
      now: nowIso,
    });

    return { status: 200, body: { success: true } };
  }

  if (notification.amountVnd !== order.amountVnd) {
    // The amount is part of the proof: a payment of another amount never
    // grants the plan. An operator settles it by hand.
    await input.repository.saveEvent({
      id: generateToken(16),
      userId: order.userId,
      type: "PAYMENT_AMOUNT_MISMATCH",
      provider: SEPAY_PROVIDER,
      providerEventId: `MISMATCH:${notification.transactionId ?? order.invoiceNumber}`,
      plan: order.plan,
      status: null,
      payload: {
        invoiceNumber: order.invoiceNumber,
        expectedVnd: order.amountVnd,
        reportedVnd: notification.amountVnd,
      },
      now: nowIso,
    });

    return { status: 200, body: { success: true } };
  }

  const claimed = await input.repository.markOrderPaid({
    invoiceNumber: order.invoiceNumber,
    providerTransactionId: notification.transactionId,
    now: nowIso,
  });

  if (!claimed && order.status !== "PAID") {
    // The order failed or vanished in the meantime: nothing to apply.
    return { status: 200, body: { success: true } };
  }

  // A paid order is applied even when an earlier notification already moved
  // it to `PAID`: that notification may have failed before the plan was
  // granted. `activateOrder` is idempotent per invoice.
  await input.billing.activateOrder({
    ...order,
    status: "PAID",
    providerTransactionId:
      notification.transactionId ?? order.providerTransactionId,
    paidAt: order.paidAt ?? nowIso,
  });

  return { status: 200, body: { success: true } };
}
