import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  BillingApiError,
  cancelSubscription,
  getBillingPlans,
  getEntitlements,
  getSubscription,
  getTrial,
  getUsage,
  openPortal,
  restorePurchases,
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

  it("reads the subscription with the bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        subscription: null,
        effectivePlan: "FREE",
        effectiveStatus: "FREE",
        entitlements: [],
        trial: { eligible: true, active: false, daysRemaining: null, trialDays: 7 },
      }),
    );

    const result = await getSubscription("session-token");

    expect(result.effectivePlan).toBe("FREE");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/subscription");
    expect(init.headers.authorization).toBe("Bearer session-token");
  });

  it("reads the usage of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ usages: [] }),
    );

    const result = await getUsage("session-token");

    expect(result.usages).toEqual([]);

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(url).toContain("/billing/usage");
  });

  it("sends the channel of the mobile app to the checkout", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        subscription: null,
        effectivePlan: "FREE",
        effectiveStatus: "FREE",
        entitlements: [],
        trial: { eligible: true, active: false, daysRemaining: null, trialDays: 7 },
      }),
    );

    await startCheckout("session-token", "PRO", "MONTHLY");

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toMatchObject({
      plan: "PRO",
      billingInterval: "MONTHLY",
      channel: "MOBILE",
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

    await expect(
      startCheckout("session-token", "PRO", "MONTHLY"),
    ).rejects.toMatchObject({ code: "BILLING_PROVIDER_UNAVAILABLE" });
  });

  it("reports a typed error for a failed request", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ error: { code: "BILLING_INTERNAL_ERROR", message: "No." } }, 500),
    );

    await expect(cancelSubscription("session-token")).rejects.toBeInstanceOf(
      BillingApiError,
    );
  });

  it("reads the entitlements of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ plan: "FREE", status: "FREE", entitlements: [] }),
    );

    const result = await getEntitlements("session-token");

    expect(result.plan).toBe("FREE");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/entitlements");
    expect(init.headers.authorization).toBe("Bearer session-token");
  });

  it("reads the state of the trial of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        trial: {
          eligible: true,
          active: false,
          daysRemaining: null,
          trialDays: 7,
        },
      }),
    );

    const result = await getTrial("session-token");

    expect(result.eligible).toBe(true);

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(url).toContain("/billing/trial");
  });

  it("opens the portal of the subscriber", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        subscription: null,
        effectivePlan: "FREE",
        effectiveStatus: "FREE",
        entitlements: [],
        trial: { eligible: true, active: false, daysRemaining: null, trialDays: 7 },
      }),
    );

    await openPortal("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/portal");
    expect(init.method).toBe("POST");
  });

  it("restores the purchases of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        subscription: null,
        effectivePlan: "FREE",
        effectiveStatus: "FREE",
        entitlements: [],
        trial: { eligible: true, active: false, daysRemaining: null, trialDays: 7 },
      }),
    );

    await restorePurchases("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/restore");
    expect(init.method).toBe("POST");
  });

  it("resumes the subscription of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        subscription: null,
        effectivePlan: "FREE",
        effectiveStatus: "FREE",
        entitlements: [],
        trial: { eligible: true, active: false, daysRemaining: null, trialDays: 7 },
      }),
    );

    await resumeSubscription("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/billing/resume");
    expect(init.method).toBe("POST");
  });
});
