import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/src/lib/api";

import {
  cancelSubscription,
  getBillingPlans,
  getSubscription,
  getUsage,
  goToCheckout,
  resumeSubscription,
  startCheckout,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const emptySubscription = {
  subscription: null,
  effectivePlan: "FREE",
  effectiveStatus: "FREE",
  entitlements: [],
  trial: { eligible: true, active: false, daysRemaining: null, trialDays: 7 },
};

describe("the billing api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("reads the catalogue of the plans without a credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ plans: [] }),
    );

    await getBillingPlans();

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/plans");
    expect(init).toBeUndefined();
  });

  it("reads the subscription with the cookie of the session", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(emptySubscription),
    );

    const result = await getSubscription();

    expect(result.effectivePlan).toBe("FREE");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/subscription");
    expect(init.credentials).toBe("include");
  });

  it("reads the usage of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ usages: [] }),
    );

    const result = await getUsage();

    expect(result.usages).toEqual([]);
  });

  it("sends the channel of the web app to the checkout", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(emptySubscription),
    );

    await startCheckout("PRO", "MONTHLY");

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toMatchObject({
      plan: "PRO",
      billingInterval: "MONTHLY",
      channel: "WEB",
    });
  });

  it("reports that the purchase is not available yet", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "BILLING_PROVIDER_UNAVAILABLE",
            message: "The purchase of a plan is not available yet.",
          },
        },
        501,
      ),
    );

    await expect(startCheckout("PRO", "MONTHLY")).rejects.toMatchObject({
      code: "BILLING_PROVIDER_UNAVAILABLE",
    });
  });

  it("reports a typed error for a failed request", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        { error: { code: "BILLING_INTERNAL_ERROR", message: "No." } },
        500,
      ),
    );

    await expect(cancelSubscription()).rejects.toBeInstanceOf(ApiError);
  });

  it("posts the signed fields of the checkout to the gateway", () => {
    const submit = vi
      .spyOn(HTMLFormElement.prototype, "submit")
      .mockImplementation(() => undefined);

    goToCheckout({
      id: "AIVO1",
      url: "https://pay-sandbox.sepay.vn/v1/checkout/init",
      method: "POST",
      fields: { merchant: "SP-TEST-1", order_amount: "79000", signature: "abc=" },
      expiresAt: "2026-11-19T05:00:00.000Z",
    });

    const form = document.body.querySelector("form");

    expect(submit).toHaveBeenCalledTimes(1);
    expect(form?.getAttribute("action")).toBe(
      "https://pay-sandbox.sepay.vn/v1/checkout/init",
    );
    expect(form?.method.toUpperCase()).toBe("POST");
    expect(
      Object.fromEntries(new FormData(form as HTMLFormElement).entries()),
    ).toEqual({ merchant: "SP-TEST-1", order_amount: "79000", signature: "abc=" });

    form?.remove();
  });

  it("resumes the subscription of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(emptySubscription),
    );

    await resumeSubscription();

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/resume");
    expect(init.method).toBe("POST");
  });
});
