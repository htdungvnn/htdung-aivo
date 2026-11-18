import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemorySubscriptionRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";

import { createBillingRoutes } from "./billing.routes";

/**
 * Build the billing routes and the routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-11-15T04:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemorySubscriptionRepository();
  const emailService = createRecordingEmailService();
  const config = createTestConfig();

  const authApp = createAuthRoutes({
    config,
    repository: authRepository,
    rateLimitRepository: {
      consume: async () => ({ allowed: true, remaining: 0 }),
    },
    emailService,
    providers: {},
    now: clock.now,
    allowedOrigins: config.webAllowedRedirects,
  });

  const app = createBillingRoutes({
    config,
    authRepository,
    repository,
    now: clock.now,
  });

  return { app, authApp, clock, repository, emailService };
}

/**
 * Sign a user in and return the bearer credential and the identifier of the
 * user.
 */
async function signIn(
  context: ReturnType<typeof createApp>,
): Promise<{ token: string; userId: string }> {
  await context.authApp.request("/email/otp/request", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "hello@example.com" }),
  });

  const code = context.emailService.sent[0]!.code;

  const response = await context.authApp.request("/email/otp/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "hello@example.com",
      code,
      client: "mobile",
    }),
  });

  const body = (await response.json()) as { token: string };

  const session = await context.authApp.request("/session", {
    headers: { authorization: `Bearer ${body.token}` },
  });

  const sessionBody = (await session.json()) as { user: { id: string } };

  return { token: body.token, userId: sessionBody.user.id };
}

describe("the billing routes", () => {
  it("lists the plans without a session", async () => {
    const context = createApp();

    const response = await context.app.request("/plans");

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      plans: { plan: string; monthlyPriceVnd: number }[];
    };

    expect(body.plans).toHaveLength(3);
    expect(body.plans[2]?.monthlyPriceVnd).toBe(149_000);
  });

  it("refuses an unauthenticated request", async () => {
    const context = createApp();

    const response = await context.app.request("/subscription");

    expect(response.status).toBe(401);
  });

  it("answers with the Free plan for a user without a subscription", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/subscription", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      effectivePlan: string;
      effectiveStatus: string;
      trial: { eligible: boolean };
    };

    expect(body.effectivePlan).toBe("FREE");
    expect(body.effectiveStatus).toBe("FREE");
    expect(body.trial.eligible).toBe(true);
  });

  it("answers with the entitlements of the user", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/entitlements", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      plan: string;
      entitlements: { feature: string; enabled: boolean }[];
    };

    expect(body.plan).toBe("FREE");
    expect(
      body.entitlements.find(
        (entitlement) => entitlement.feature === "MEAL_PLAN",
      )?.enabled,
    ).toBe(false);
  });

  it("answers with the usage of the user", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/usage", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      usages: { feature: string; used: number; remaining: number | null }[];
    };

    const coach = body.usages.find((usage) => usage.feature === "AI_COACH");

    expect(coach?.used).toBe(0);
    // Three questions to the coach a day, on every plan, during the beta.
    expect(coach?.remaining).toBe(3);
  });

  it("answers with the state of the trial", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/trial", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      trial: { eligible: boolean; trialDays: number };
    };

    expect(body.trial.eligible).toBe(true);
    expect(body.trial.trialDays).toBe(7);
  });

  it("reports that the purchase is not available yet", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/checkout", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        plan: "PRO",
        billingInterval: "MONTHLY",
        channel: "WEB",
      }),
    });

    expect(response.status).toBe(501);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("BILLING_PROVIDER_UNAVAILABLE");
  });

  it("refuses an invalid checkout request", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/checkout", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ plan: "UNKNOWN" }),
    });

    expect(response.status).toBe(400);
  });

  it("reports that the portal is not available yet", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/portal", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(501);
  });

  it("reports that there is nothing to cancel", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/cancel", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(409);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("BILLING_NOTHING_TO_CANCEL");
  });

  it("cancels the subscription of a user", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveSubscription({
      id: "sub-1",
      userId,
      plan: "PRO",
      status: "ACTIVE",
      billingInterval: "MONTHLY",
      trialStartedAt: null,
      trialEndsAt: null,
      currentPeriodStartedAt: "2026-11-01T00:00:00.000Z",
      currentPeriodEndsAt: "2026-12-01T00:00:00.000Z",
      cancelAtPeriodEnd: false,
      priceVersion: "AIVO_PRO_V1",
      provider: null,
      providerCustomerId: null,
      providerSubscriptionId: null,
      now: "2026-11-01T00:00:00.000Z",
    });

    const response = await context.app.request("/cancel", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      subscription: { cancelAtPeriodEnd: boolean };
    };

    expect(body.subscription.cancelAtPeriodEnd).toBe(true);
  });

  it("resumes the subscription of a user", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveSubscription({
      id: "sub-1",
      userId,
      plan: "PRO",
      status: "ACTIVE",
      billingInterval: "MONTHLY",
      trialStartedAt: null,
      trialEndsAt: null,
      currentPeriodStartedAt: "2026-11-01T00:00:00.000Z",
      currentPeriodEndsAt: "2026-12-01T00:00:00.000Z",
      cancelAtPeriodEnd: true,
      priceVersion: "AIVO_PRO_V1",
      provider: null,
      providerCustomerId: null,
      providerSubscriptionId: null,
      now: "2026-11-01T00:00:00.000Z",
    });

    const response = await context.app.request("/resume", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      subscription: { cancelAtPeriodEnd: boolean };
    };

    expect(body.subscription.cancelAtPeriodEnd).toBe(false);
  });

  it("reports that the restore is not available yet", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/restore", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(501);
  });
});
