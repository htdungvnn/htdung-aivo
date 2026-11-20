import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryHealthRepository,
  createMemoryMissionRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createMemorySubscriptionRepository,
  createMemoryWeeklyReportRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { createOnboardingRoutes } from "../onboarding/onboarding.routes";
import { FeatureGuard } from "../billing/billing.guard";
import { BillingService } from "../billing/billing.service";


import { resolveWeeklyReportConfig } from "./weekly-report.config";
import { createWeeklyReportRoutes } from "./weekly-report.routes";

/**
 * Build the weekly report routes and the routes they share.
 *
 * The guard is real, so the depth of the report is resolved from the
 * entitlements of the user exactly like it is in production.
 */
function createApp() {
  const clock = createClock(new Date("2026-11-14T04:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const reportRepository = createMemoryWeeklyReportRepository();
  const missionRepository = createMemoryMissionRepository();
  const bodyRepository = createMemoryBodyRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const nutritionRepository = createMemoryNutritionRepository();
  const coachRepository = createMemoryCoachRepository();
  const healthRepository = createMemoryHealthRepository();
  const emailService = createRecordingEmailService();
  const config = createTestConfig();

  const subscriptionRepository = createMemorySubscriptionRepository();

  const billing = new BillingService({
    repository: subscriptionRepository,
    config: {
      trialDays: 7,
      trialPlan: "PRO",
      defaultTimeZone: "Asia/Ho_Chi_Minh",
      eventHistoryLimit: 50,
    },
    now: clock.now,
  });

  const guard = new FeatureGuard(billing);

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

  const app = createWeeklyReportRoutes({
    config,
    authRepository,
    repository: reportRepository,
    missionRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    bodyRepository,
    healthRepository,
    weeklyReportConfig: resolveWeeklyReportConfig({}),
    guard,
    now: clock.now,
  });

  return {
    app,
    authApp,
    onboardingApp,
    clock,
    authRepository,
    reportRepository,
    missionRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    bodyRepository,
    healthRepository,
    emailService,
    config,
    subscriptionRepository,
    billing,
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
 * Give the user a plan, so the report has a goal and a target to show.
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

describe("the weekly report routes", () => {
  it("refuses an unauthenticated request", async () => {
    const context = createApp();

    const response = await context.app.request("/");

    expect(response.status).toBe(401);
  });

  it("refuses an invalid timezone", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/?tz=Not/AZone", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
  });

  it("generates the report of the last completed week", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      report: {
        periodStart: string;
        periodEnd: string;
        status: string;
        isFirstReport: boolean;
      } | null;
    };

    // The clock is the Saturday of the week, so the last completed week is
    // the week before it.
    expect(body.report?.periodStart).toBe("2026-11-02");
    expect(body.report?.periodEnd).toBe("2026-11-08");
    expect(body.report?.status).toBe("GENERATED");
    expect(body.report?.isFirstReport).toBe(true);
  });

  it("writes the report with the engine alone", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      report: { status: string; aiGeneratedAt: string | null } | null;
    };

    expect(body.report?.status).toBe("GENERATED");
    expect(body.report?.aiGeneratedAt).toBeNull();
  });

  it("generates one report per period", async () => {
    const context = createApp();
    const token = await signIn(context);

    const first = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const second = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const firstBody = (await first.json()) as { report: { id: string } | null };
    const secondBody = (await second.json()) as { report: { id: string } | null };

    expect(firstBody.report?.id).toBe(secondBody.report?.id);
  });

  it("shows the report in the history", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const response = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      reports: { periodStart: string; periodEnd: string }[];
    };

    expect(body.reports).toHaveLength(1);
    expect(body.reports[0]?.periodStart).toBe("2026-11-02");
  });

  it("generates the report of the last completed week in the history", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      reports: { id: string; periodStart: string; periodEnd: string }[];
    };

    expect(body.reports).toHaveLength(1);
    expect(body.reports[0]?.periodStart).toBe("2026-11-02");
    expect(body.reports[0]?.periodEnd).toBe("2026-11-08");
  });

  it("never creates a second report for the same period", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    const response = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      reports: { id: string }[];
    };

    expect(body.reports).toHaveLength(1);
  });

  it("keeps a missing metric missing instead of reporting a zero", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      report: {
        overview: { id: string; value: number | null; state: string }[];
      } | null;
    };

    const calories = body.report?.overview.find(
      (metric) => metric.id === "nutrition.calories",
    );

    expect(calories?.value).toBe(null);
    expect(calories?.state).toBe("NO_DATA");
  });

  it("answers with one report of the user", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const list = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    const listBody = (await list.json()) as { reports: { id: string }[] };

    const response = await context.app.request(
      `/${encodeURIComponent(listBody.reports[0]!.id)}`,
      { headers: { authorization: `Bearer ${token}` } },
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as { report: { id: string } };

    expect(body.report.id).toBe(listBody.reports[0]!.id);
  });

  it("refuses the report of another user", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/another-user:wr_report", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(404);
  });

  it("answers with the default preferences", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/preferences", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      preferences: {
        enabled: boolean;
        deliveryDay: number;
        deliveryHour: number;
        detailLevel: string;
      };
    };

    expect(body.preferences.enabled).toBe(true);
    expect(body.preferences.deliveryDay).toBe(1);
    expect(body.preferences.deliveryHour).toBe(7);
    expect(body.preferences.detailLevel).toBe("SUMMARY");
  });

  it("stores the preferences of the user", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        enabled: true,
        deliveryDay: 0,
        deliveryHour: 20,
        timezone: "Asia/Ho_Chi_Minh",
        detailLevel: "MINIMAL",
        emailEnabled: false,
      }),
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      preferences: { deliveryDay: number; detailLevel: string; emailEnabled: boolean };
    };

    expect(body.preferences.deliveryDay).toBe(0);
    expect(body.preferences.detailLevel).toBe("MINIMAL");
    expect(body.preferences.emailEnabled).toBe(false);
  });

  it("refuses invalid preferences", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        enabled: true,
        deliveryDay: 9,
        deliveryHour: 20,
        timezone: "Asia/Ho_Chi_Minh",
        detailLevel: "MINIMAL",
        emailEnabled: false,
      }),
    });

    expect(response.status).toBe(400);
  });
});

describe("the depth of the weekly report", () => {
  it("keeps a basic report for the Free plan", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      report: {
        depth: string;
        content: { insights: unknown[]; nextWeekFocus: unknown[] };
      } | null;
    };

    expect(body.report?.depth).toBe("BASIC");
    expect(body.report?.content.insights).toEqual([]);
    expect(body.report?.content.nextWeekFocus).toEqual([]);
  });

  it("gives the full report to a plan that carries the feature", async () => {
    const context = createApp();
    const token = await signIn(context);

    const user = await context.authRepository.findUserByEmail(
      "hello@example.com",
    );

    await context.billing.startTrial(user!.id);

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      report: { depth: string } | null;
    };

    expect(body.report?.depth).toBe("FULL");
  });

  it("never lets the client choose the depth", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/latest?depth=FULL", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      report: { depth: string } | null;
    };

    expect(body.report?.depth).toBe("BASIC");
  });
});

describe("the weekly report and the materialized health state", () => {
  it("reads the target that was in force from the snapshot", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const user = await context.authRepository.findUserByEmail(
      "hello@example.com",
    );

    await context.healthRepository.saveSnapshot({
      id: "snapshot-1",
      userId: user!.id,
      date: "2026-11-05",
      timezone: "Asia/Ho_Chi_Minh",
      nutritionTarget: {
        calories: 1943,
        proteinGrams: 130,
        fatGrams: 59,
        carbohydrateGrams: 200,
      },
      bodyState: null,
      recovery: "GOOD",
      load: null,
      dailySteps: 8000,
      missingInputs: [],
      computedAt: "2026-11-05T09:00:00.000Z",
    });

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      report: {
        nutrition: {
          targetCalories: number | null;
          targetProteinGrams: number | null;
        };
      } | null;
    };

    expect(body.report?.nutrition.targetCalories).toBe(1943);
    expect(body.report?.nutrition.targetProteinGrams).toBe(130);
  });

  it("reads the recovery of the week from the snapshot", async () => {
    const context = createApp();
    const token = await signIn(context);
    await completeOnboarding(context, token);

    const user = await context.authRepository.findUserByEmail(
      "hello@example.com",
    );

    await context.healthRepository.saveSnapshot({
      id: "snapshot-1",
      userId: user!.id,
      date: "2026-11-05",
      timezone: "Asia/Ho_Chi_Minh",
      nutritionTarget: null,
      bodyState: null,
      recovery: "LOW",
      load: null,
      dailySteps: null,
      missingInputs: [],
      computedAt: "2026-11-05T09:00:00.000Z",
    });

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      report: { recovery: { state: string } } | null;
    };

    expect(body.report?.recovery.state).toBe("recovery_recommended");
  });

  it("keeps the recovery missing for a user without a snapshot", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/latest", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      report: { recovery: { state: string } } | null;
    };

    expect(body.report?.recovery.state).toBe("insufficient_data");
  });
});
