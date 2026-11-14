import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { createBodyRoutes } from "../body/body.routes";

import { resolveAnalysisConfig } from "./analysis.config";
import { createAnalysisRoutes } from "./analysis.routes";

/**
 * Build the analysis routes and the authentication routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-11-14T00:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const bodyRepository = createMemoryBodyRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const nutritionRepository = createMemoryNutritionRepository();
  const coachRepository = createMemoryCoachRepository();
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

  const app = createAnalysisRoutes({
    config,
    authRepository,
    bodyRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    analysisConfig: resolveAnalysisConfig({}),
    now: clock.now,
  });

  // The body routes share the repository with the analysis routes, so a
  // measurement stored through them is visible to the analysis.
  const bodyApp = createBodyRoutes({
    config,
    authRepository,
    repository: bodyRepository,
    now: clock.now,
    generateId: () => "measurement-1",
  });

  return {
    app,
    bodyApp,
    authApp,
    clock,
    bodyRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    emailService,
    config,
  };
}

/**
 * Sign a user in and return the bearer credential.
 */
async function signIn(context: ReturnType<typeof createApp>): Promise<string> {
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

  return body.token;
}

describe("the analysis routes", () => {
  it("refuses an unauthenticated overview", async () => {
    const context = createApp();

    const response = await context.app.request("/overview");

    expect(response.status).toBe(401);
  });

  it("refuses an unauthenticated read of every domain", async () => {
    const context = createApp();

    for (const path of [
      "/body",
      "/nutrition",
      "/workouts",
      "/movement",
      "/recovery",
      "/insights",
    ]) {
      const response = await context.app.request(path);

      expect(response.status).toBe(401);
    }
  });

  it("answers with an overview of an empty account", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/overview", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      period: string;
      body: { currentWeightKg: number | null; sampleCount: number };
      nutrition: { averageCalories: number | null; trackedDays: number };
      insights: unknown[];
    };

    expect(body.period).toBe("30d");
    // A user who never measured anything gets a missing value, never a zero.
    expect(body.body.currentWeightKg).toBeNull();
    expect(body.body.sampleCount).toBe(0);
    expect(body.nutrition.averageCalories).toBeNull();
    expect(body.nutrition.trackedDays).toBe(0);
    expect(body.insights).toEqual([]);
  });

  it("rejects an invalid period", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/overview?period=42d", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
  });

  it("rejects a range that is not a range", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request(
      "/overview?from=2026-11-01&to=2026-10-01",
      { headers: { authorization: `Bearer ${token}` } },
    );

    expect(response.status).toBe(400);
  });

  it("rejects a range that is longer than a year", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request(
      "/overview?from=2024-01-01&to=2026-01-01",
      { headers: { authorization: `Bearer ${token}` } },
    );

    expect(response.status).toBe(400);
  });

  it("answers with the measurements of the user", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.bodyApp.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        weightKg: 76.4,
        measuredAt: "2026-11-13T07:30:00.000Z",
      }),
    });

    const response = await context.app.request("/body", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      body: { currentWeightKg: number | null; sampleCount: number };
    };

    expect(body.body.currentWeightKg).toBe(76.4);
    expect(body.body.sampleCount).toBe(1);
  });

  it("answers with the insights of the period", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/insights", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      period: string;
      insights: unknown[];
    };

    expect(body.period).toBe("30d");
    expect(body.insights).toEqual([]);
  });

  it("never exposes the analytics of another user", async () => {
    const context = createApp();
    const token = await signIn(context);

    // A measurement of somebody else is stored under another owner.
    await context.bodyRepository.createMeasurement({
      id: "measurement-2",
      userId: "another-user",
      weightKg: 90,
      bodyFatPercent: null,
      waistCm: null,
      measuredAt: "2026-11-13T07:30:00.000Z",
      now: "2026-11-13T07:30:00.000Z",
    });

    const response = await context.app.request("/body", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      body: { sampleCount: number };
    };

    // The measurement belongs to another user, so the caller sees nothing.
    expect(body.body.sampleCount).toBe(0);
  });

  it("answers with the public error shape", async () => {
    const context = createApp();

    const response = await context.app.request("/overview");

    const body = (await response.json()) as {
      error: { code: string; message: string };
    };

    expect(body.error.code).toBe("SESSION_INVALID");
    expect(body.error.message.length).toBeGreaterThan(0);
  });
});
