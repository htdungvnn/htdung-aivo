import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  buildSePayCheckoutFields,
  parseSePayNotification,
  resolveSePayConfig,
  sepayCheckoutUrl,
  signSePayFields,
  type SePayConfig,
} from "./sepay";

const config: SePayConfig = {
  merchantId: "SP-TEST-AIVO",
  secretKey: "spsk_test_secret",
  ipnSecretKey: "ipn-secret",
  environment: "sandbox",
  returnUrl: "https://web.aivo.website/profile/subscription",
};

describe("the SePay configuration", () => {
  it("is missing without a merchant id or a secret key", () => {
    expect(resolveSePayConfig({}, "https://x")).toBeNull();
    expect(
      resolveSePayConfig({ SEPAY_MERCHANT_ID: "SP-TEST-1" }, "https://x"),
    ).toBeNull();
  });

  it("defaults to the sandbox and to the fallback return page", () => {
    const resolved = resolveSePayConfig(
      { SEPAY_MERCHANT_ID: "SP-TEST-1", SEPAY_SECRET_KEY: "k" },
      "https://web.aivo.website/profile/subscription",
    );

    expect(resolved?.environment).toBe("sandbox");
    expect(resolved?.ipnSecretKey).toBeNull();
    expect(resolved?.returnUrl).toBe(
      "https://web.aivo.website/profile/subscription",
    );
  });

  it("posts to the gateway of the environment", () => {
    expect(sepayCheckoutUrl("sandbox")).toBe(
      "https://pay-sandbox.sepay.vn/v1/checkout/init",
    );
    expect(sepayCheckoutUrl("production")).toBe(
      "https://pay.sepay.vn/v1/checkout/init",
    );
  });
});

describe("the SePay signature", () => {
  it("signs the signed fields in the order of the form, like the SDK", async () => {
    const fields: [string, string][] = [
      ["merchant", "TEST_MERCHANT"],
      ["currency", "VND"],
      ["order_amount", "100000"],
      ["operation", "PURCHASE"],
      ["order_description", "Test order"],
      ["order_invoice_number", "INV_001"],
      // Not a signed field: it never changes the signature.
      ["unsigned_note", "ignored"],
    ];

    const expected = createHmac("sha256", "test_secret_key")
      .update(
        "merchant=TEST_MERCHANT,currency=VND,order_amount=100000,operation=PURCHASE,order_description=Test order,order_invoice_number=INV_001",
      )
      .digest("base64");

    expect(await signSePayFields(fields, "test_secret_key")).toBe(expected);
  });

  it("builds a signed checkout form with the three return pages", async () => {
    const fields = await buildSePayCheckoutFields(config, {
      invoiceNumber: "AIVO-1",
      amountVnd: 79_000,
      description: "AIVO Plus 1 thang",
    });

    expect(fields["order_amount"]).toBe("79000");
    expect(fields["success_url"]).toBe(
      "https://web.aivo.website/profile/subscription?payment=success&invoice=AIVO-1",
    );
    expect(fields["cancel_url"]).toContain("payment=cancel");

    const { signature, ...rest } = fields;
    expect(signature).toBe(
      await signSePayFields(Object.entries(rest), config.secretKey),
    );
  });
});

describe("the SePay notification", () => {
  it("reads a paid order", () => {
    expect(
      parseSePayNotification({
        timestamp: 1_763_520_000,
        notification_type: "ORDER_PAID",
        order: { order_invoice_number: "AIVO-1", order_amount: "79000" },
        transaction: { transaction_id: 12345 },
        customer: {},
      }),
    ).toEqual({
      type: "ORDER_PAID",
      invoiceNumber: "AIVO-1",
      amountVnd: 79_000,
      transactionId: "12345",
    });
  });

  it("refuses a body without an invoice number", () => {
    expect(parseSePayNotification({ notification_type: "ORDER_PAID" })).toBeNull();
    expect(parseSePayNotification("nope")).toBeNull();
    expect(parseSePayNotification(null)).toBeNull();
  });
});
