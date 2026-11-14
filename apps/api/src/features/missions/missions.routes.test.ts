import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryMissionRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { createOnboardingRoutes } from "../onboarding/onboarding.routes";

import { resolveMissionsConfig } from "./missions.config";
import { createMissionsRoutes } from "./missions.routes";

/**
 * Build the missions routes and the routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-11-14T04:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const missionRepository = createMemoryMissionRepository();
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

  const onboardingApp = createOnboardingRoutes({
    config,
    authRepository,
    repository: onboardingRepository,
    now: clock.now,
  });

  const app = createMissionsRoutes({
    config,
    authRepository,
    repository: missionRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    bodyRepository,
    missionsConfig: resolveMissionsConfig({}),
    now: clock.now,
  });

  return {
    app,
    authApp,
    onboardingApp,
    clock,
    missionRepository,
    onboardingRepository,
    nutritionRepository,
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

/**
 * Give the user a plan, so the missions have something to be generated from.
 */
async function completeOnboarding(
  context: ReturnType<typeof createApp>,
  token: string,
): Promise<void> {
  await context.onboardingApp.request("/", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      currentStep: "REVIEW",
      profile: {
        primaryGoal: "LOSE_FAT",
        age: 30,
        physiologicalProfile: "MALE",
        units: "METRIC",
        heightCm: 175,
        weightKg: 78,
        targetWeightKg: 72,
        activityLevel: "LIGHTLY_ACTIVE",
        trainingExperience: "REGULAR",
        workoutLocations: ["GYM"],
        availableEquipment: ["FULL_GYM"],
        workoutDaysPerWeek: 3,
        workoutDurationMinutes: 30,
        workoutPreferences: ["STRENGTH"],
        nutritionStyle: "HIGH_PROTEIN",
        foodContext: "MOSTLY_VIETNAMESE",
        sleepRange: "SEVEN_TO_EIGHT",
        preferredTrainingTime: "EVENING",
      },
    }),
  });

  await context.onboardingApp.request("/complete", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });
}

describe("the missions routes", () => {
  it("refuses an unauthenticated request", async () => {
    const context = createApp();

    const response = await context.app.request("/today");

    expect(response.status).toBe(401);
  });

  it("refuses an invalid timezone", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/today?tz=Not/AZone", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
  });

  it("answers with no mission for a user without a plan", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      missions: unknown[];
      progress: { totalMissionCount: number };
    };

    expect(body.missions).toEqual([]);
    expect(body.progress.totalMissionCount).toBe(0);
  });

  it("generates the missions of the day for a user with a plan", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const response = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      date: string;
      missions: { kind: string; xpReward: number }[];
      progress: { totalMissionCount: number };
    };

    expect(body.date).toBe("2026-11-14");
    expect(body.missions.length).toBeGreaterThan(0);
    expect(body.progress.totalMissionCount).toBe(body.missions.length);
  });

  it("uses the timezone of the client for the day", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const response = await context.app.request("/today?tz=Asia/Ho_Chi_Minh", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as { date: string };

    expect(body.date).toBe("2026-11-14");
  });

  it("completes a mission by hand", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const today = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await today.json()) as {
      missions: { id: string; manual: boolean; status: string }[];
    };

    const manual = body.missions.find((mission) => mission.manual);

    expect(manual).toBeDefined();

    const response = await context.app.request(
      `/${encodeURIComponent(manual!.id)}/complete`,
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
      },
    );

    expect(response.status).toBe(200);

    const completed = (await response.json()) as {
      mission: { status: string };
      progress: { completedMissionCount: number };
    };

    expect(completed.mission.status).toBe("COMPLETED");
    expect(completed.progress.completedMissionCount).toBe(1);
  });

  it("refuses to complete a mission that a platform verifies", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const today = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await today.json()) as {
      missions: { id: string; manual: boolean }[];
    };

    const verified = body.missions.find((mission) => !mission.manual);

    expect(verified).toBeDefined();

    const response = await context.app.request(
      `/${encodeURIComponent(verified!.id)}/complete`,
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
      },
    );

    expect(response.status).toBe(404);
  });

  it("refuses a mission of another user", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const response = await context.app.request(
      "/another-user:2026-11-14:MORNING_CHECK_IN/complete",
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
      },
    );

    expect(response.status).toBe(404);
  });

  it("answers with the calendar of the streak", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const response = await context.app.request("/calendar", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      from: string;
      to: string;
      days: { date: string; state: string }[];
    };

    expect(body.days.length).toBeGreaterThan(0);
    expect(body.to).toBe("2026-11-14");
  });

  it("refuses an invalid month", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/calendar?month=2026-13", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
  });

  it("answers with the streak of the user", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/streak", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      streak: { currentStreak: number };
      level: { level: number };
    };

    expect(body.streak.currentStreak).toBe(0);
    expect(body.level.level).toBe(1);
  });
});
