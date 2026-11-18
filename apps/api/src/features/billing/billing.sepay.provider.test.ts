import { describe, expect, it } from "vitest";

import { createClock, createMemorySubscriptionRepository } from "../../../test/fakes/memory";

import { SubscriptionError } from "./billing.errors";
import { handleSePayIpn, SePayPaymentProvider } from "./billing.sepay.provider";
import { addUtcMonths, BillingService } from "./billing.service";
import type { SePayConfig } from "./sepay";

const config: SePayConfig = {
  merchantId: "SP-TEST-AIVO",
  secretKey: "spsk_test_secret",
  ipnSecretKey: "ipn-secret",
  environment: "sandbox",
  returnUrl: "https://web.aivo.website/profile/subscription",
};

function setup() {
  const clock = createClock(new Date("2026-11-19T04:00:00.000Z"));
  const repository = createMemorySubscriptionRepository();
  const billing = new BillingService({
    repository,
    config: {
      trialDays: 7,
      trialPlan: "PRO",
      defaultTimeZone: "Asia/Ho_Chi_Minh",
      eventHistoryLimit: 50,
    },
    now: clock.now,
  });
  const provider = new SePayPaymentProvider(config, repository, clock.now);

  const ipn = (body: unknown, secret: string | null = "ipn-secret") =>
    handleSePayIpn({
      secretHeader: secret,
      body,
      config,
      repository,
      billing,
      now: clock.now,
    });

  const paid = (invoice: string, amount: number | string, transactionId = "txn-1") => ({
    timestamp: 1_763_520_000,
    notification_type: "ORDER_PAID",
    order: { order_invoice_number: invoice, order_amount: amount },
    transaction: { transaction_id: transactionId },
    customer: {},
  });

  return { clock, repository, billing, provider, ipn, paid };
}

describe("the SePay checkout", () => {
  it("creates a pending order and a signed form at the price of the catalogue", async () => {
    const { provider, repository } = setup();

    const session = await provider.createCheckout({
      userId: "user-1",
      plan: "PLUS",
      billingInterval: "ANNUAL",
      channel: "WEB",
      now: "2026-11-19T04:00:00.000Z",
    });

    expect(session.method).toBe("POST");
    expect(session.url).toBe("https://pay-sandbox.sepay.vn/v1/checkout/init");
    expect(session.fields["order_amount"]).toBe("790000");
    expect(session.fields["order_invoice_number"]).toBe(session.id);
    expect(session.fields["signature"]).toBeTruthy();
    expect(session.id).toMatch(/^AIVO20261119[A-Z0-9]+$/);

    const order = await repository.findOrderByInvoice(session.id);
    expect(order?.status).toBe("PENDING");
    expect(order?.amountVnd).toBe(790_000);
    expect(order?.priceVersion).toBe("AIVO_PLUS_V1");
  });

  it("refuses a purchase inside the mobile apps", async () => {
    const { provider } = setup();

    await expect(
      provider.createCheckout({
        userId: "user-1",
        plan: "PRO",
        billingInterval: "MONTHLY",
        channel: "IOS",
        now: "2026-11-19T04:00:00.000Z",
      }),
    ).rejects.toBeInstanceOf(SubscriptionError);
  });
});

describe("the SePay IPN", () => {
  async function checkout(
    provider: SePayPaymentProvider,
    plan: "PLUS" | "PRO" = "PLUS",
    billingInterval: "MONTHLY" | "ANNUAL" = "MONTHLY",
  ) {
    return provider.createCheckout({
      userId: "user-1",
      plan,
      billingInterval,
      channel: "WEB",
      now: "2026-11-19T04:00:00.000Z",
    });
  }

  it("refuses a notification without the secret", async () => {
    const { ipn, paid } = setup();

    expect((await ipn(paid("AIVO-1", 79_000), null)).status).toBe(401);
    expect((await ipn(paid("AIVO-1", 79_000), "wrong")).status).toBe(401);
  });

  it("grants the plan of a paid order for one month", async () => {
    const { provider, billing, ipn, paid } = setup();
    const session = await checkout(provider);

    const result = await ipn(paid(session.id, "79000"));
    const resolved = await billing.getSubscription("user-1");

    expect(result.status).toBe(200);
    expect(resolved.plan).toBe("PLUS");
    expect(resolved.status).toBe("ACTIVE");
    expect(resolved.subscription?.currentPeriodEndsAt).toBe(
      "2026-12-19T04:00:00.000Z",
    );
  });

  it("applies a repeated notification only once", async () => {
    const { provider, billing, ipn, paid, repository } = setup();
    const session = await checkout(provider);

    await ipn(paid(session.id, 79_000));
    await ipn(paid(session.id, 79_000));

    const resolved = await billing.getSubscription("user-1");
    const events = await repository.listEvents("user-1", 10);

    expect(resolved.subscription?.currentPeriodEndsAt).toBe(
      "2026-12-19T04:00:00.000Z",
    );
    expect(events.filter((event) => event.type === "PAYMENT_SUCCEEDED")).toHaveLength(1);
  });

  it("never grants the plan for another amount", async () => {
    const { provider, billing, ipn, paid, repository } = setup();
    const session = await checkout(provider);

    const result = await ipn(paid(session.id, 1_000));

    expect(result.status).toBe(200);
    expect((await billing.getSubscription("user-1")).plan).toBe("FREE");
    expect((await repository.findOrderByInvoice(session.id))?.status).toBe("PENDING");
  });

  it("acknowledges an order AIVO does not know", async () => {
    const { ipn, paid } = setup();

    expect((await ipn(paid("UNKNOWN", 79_000))).status).toBe(200);
  });

  it("extends the current period when the same plan is bought again", async () => {
    const { provider, billing, ipn, paid } = setup();

    await ipn(paid((await checkout(provider)).id, 79_000, "txn-1"));
    await ipn(paid((await checkout(provider)).id, 79_000, "txn-2"));

    const resolved = await billing.getSubscription("user-1");

    expect(resolved.subscription?.currentPeriodEndsAt).toBe(
      "2027-01-19T04:00:00.000Z",
    );
  });

  it("keeps the trial recorded after a purchase during the trial", async () => {
    const { provider, billing, ipn, paid } = setup();

    await billing.startTrial("user-1");
    await ipn(paid((await checkout(provider, "PRO", "ANNUAL")).id, 1_490_000));

    const resolved = await billing.getSubscription("user-1");

    expect(resolved.status).toBe("ACTIVE");
    expect(resolved.plan).toBe("PRO");
    expect(resolved.trial.eligible).toBe(false);
    expect(resolved.subscription?.currentPeriodEndsAt).toBe(
      "2027-11-19T04:00:00.000Z",
    );
  });
});

describe("the months of a period", () => {
  it("clamps the day to the end of a shorter month", () => {
    expect(
      addUtcMonths(new Date("2027-01-31T10:00:00.000Z"), 1).toISOString(),
    ).toBe("2027-02-28T10:00:00.000Z");
    expect(
      addUtcMonths(new Date("2027-01-15T10:00:00.000Z"), 12).toISOString(),
    ).toBe("2028-01-15T10:00:00.000Z");
  });
});
