import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryMissionRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createMemoryScheduleRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { createBodyRoutes } from "../body/body.routes";

import { resolveDashboardConfig } from "./dashboard.config";
import { createDashboardRoutes } from "./dashboard.routes";

/**
 * Build the dashboard routes and the authentication routes they share.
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

  const app = createDashboardRoutes({
    config,
    authRepository,
    bodyRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    missionRepository: createMemoryMissionRepository(),
    scheduleRepository: createMemoryScheduleRepository(),
    dashboardConfig: resolveDashboardConfig({}),
    now: clock.now,
  });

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

describe("the dashboard routes", () => {
  it("refuses an unauthenticated dashboard", async () => {
    const context = createApp();

    const response = await context.app.request("/");

    expect(response.status).toBe(401);
  });

  it("answers with an empty dashboard for an empty account", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      period: string;
      state: string;
      body: { currentValue: number | null };
      today: { calories: { consumedCalories: number | null } };
      widgets: Record<string, string>;
    };

    expect(body.period).toBe("30d");
    expect(body.state).toBe("empty");
    // A user who never measured anything gets a missing value, never a zero.
    expect(body.body.currentValue).toBeNull();
    expect(body.today.calories.consumedCalories).toBeNull();
    expect(body.widgets.body).toBe("empty");
  });

  it("rejects an invalid period", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/?period=42d", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
  });

  it("rejects an unknown timezone", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/?tz=Middle/Earth", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
  });

  it("accepts every period of the MVP", async () => {
    const context = createApp();
    const token = await signIn(context);

    for (const period of ["7d", "30d", "3m", "1y"]) {
      const response = await context.app.request(`/?period=${period}`, {
        headers: { authorization: `Bearer ${token}` },
      });

      expect(response.status).toBe(200);

      const body = (await response.json()) as { period: string };

      expect(body.period).toBe(period);
    }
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

    const response = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      body: { currentValue: number | null; sampleCount: number };
    };

    expect(body.body.currentValue).toBe(76.4);
    expect(body.body.sampleCount).toBe(1);
  });

  it("never exposes the dashboard of another user", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.bodyRepository.createMeasurement({
      id: "measurement-2",
      userId: "another-user",
      weightKg: 90,
      bodyFatPercent: null,
      waistCm: null,
      measuredAt: "2026-11-13T07:30:00.000Z",
      now: "2026-11-13T07:30:00.000Z",
    });

    const response = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      body: { sampleCount: number };
    };

    expect(body.body.sampleCount).toBe(0);
  });

  it("answers with the public error shape", async () => {
    const context = createApp();

    const response = await context.app.request("/");

    const body = (await response.json()) as {
      error: { code: string; message: string };
    };

    expect(body.error.code).toBe("SESSION_INVALID");
    expect(body.error.message.length).toBeGreaterThan(0);
  });
});
