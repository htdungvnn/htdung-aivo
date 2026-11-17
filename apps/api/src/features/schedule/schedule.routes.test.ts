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
import { createOnboardingRoutes } from "../onboarding/onboarding.routes";

import type { FeatureGuard } from "../billing/billing.guard";
import { subscriptionErrors } from "../billing/billing.errors";

import { resolveScheduleConfig } from "./schedule.config";
import { createScheduleRoutes } from "./schedule.routes";
import type {
  ScheduleAiContext,
  ScheduleAiProvider,
} from "./schedule.ai.provider";

/**
 * Build the schedule routes and the routes they share.
 */
function createApp(aiProvider?: ScheduleAiProvider, guard?: FeatureGuard) {
  const clock = createClock(new Date("2026-11-14T04:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const scheduleRepository = createMemoryScheduleRepository();
  const bodyRepository = createMemoryBodyRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const missionRepository = createMemoryMissionRepository();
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

  const app = createScheduleRoutes({
    config,
    authRepository,
    repository: scheduleRepository,
    onboardingRepository,
    missionRepository,
    coachRepository,
    bodyRepository,
    aiProvider: aiProvider ?? null,
    scheduleConfig: resolveScheduleConfig({}),
    now: clock.now,
    ...(guard ? { guard } : {}),
  });

  return {
    app,
    authApp,
    onboardingApp,
    clock,
    scheduleRepository,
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

describe("the schedule routes", () => {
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

  it("plans the day of a user with the defaults", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      date: string;
      items: { type: string; startTime: string }[];
      summary: { totalItems: number };
      conflicts: unknown[];
    };

    expect(body.date).toBe("2026-11-14");
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.summary.totalItems).toBe(body.items.length);
    expect(body.conflicts).toEqual([]);
  });

  it("plans the same day the same way twice", async () => {
    const context = createApp();
    const token = await signIn(context);

    const first = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const firstBody = (await first.json()) as {
      items: { id: string; startTime: string }[];
    };

    const second = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const secondBody = (await second.json()) as {
      items: { id: string; startTime: string }[];
    };

    expect(secondBody.items).toEqual(firstBody.items);
  });

  it("answers with the seven days of the week", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/week", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      from: string;
      to: string;
      days: { date: string; items: unknown[] }[];
    };

    expect(body.days).toHaveLength(7);
    expect(body.from).toBe("2026-11-09");
    expect(body.to).toBe("2026-11-15");
  });

  it("counts the totals of the week, so a client never counts them", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/week", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      days: { items: { type: string; status: string }[] }[];
      summary: {
        workoutItems: number;
        recoveryItems: number;
        totalItems: number;
        completedItems: number;
        remainingItems: number;
      };
    };

    const items = body.days.flatMap((day) => day.items);

    expect(body.summary.totalItems).toBe(items.length);
    expect(body.summary.workoutItems).toBe(
      items.filter((item) => item.type === "WORKOUT").length,
    );
    expect(body.summary.recoveryItems).toBe(
      items.filter((item) => item.type === "RECOVERY").length,
    );
    expect(body.summary.completedItems).toBe(
      items.filter((item) => item.status === "COMPLETED").length,
    );
  });

  it("answers with the defaults of the preferences", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/preferences", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      preferences: {
        availability: unknown[][];
        preferredWorkoutTime: string;
        workoutsPerWeek: number;
      };
    };

    expect(body.preferences.availability).toHaveLength(7);
    expect(body.preferences.preferredWorkoutTime).toBe("EVENING");
    expect(body.preferences.workoutsPerWeek).toBe(3);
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
        preferredWorkoutTime: "MORNING",
        workoutsPerWeek: 4,
        wakeUpTime: "06:00",
      }),
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      preferences: { preferredWorkoutTime: string; workoutsPerWeek: number };
    };

    expect(body.preferences.preferredWorkoutTime).toBe("MORNING");
    expect(body.preferences.workoutsPerWeek).toBe(4);
  });

  it("refuses an invalid preference", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ workoutsPerWeek: 12 }),
    });

    expect(response.status).toBe(400);
  });

  it("adds an activity to the schedule", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/items", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: "2026-11-14",
        type: "HABIT",
        title: "Evening walk",
        startTime: "17:00",
        durationMinutes: 30,
      }),
    });

    expect(response.status).toBe(201);

    const body = (await response.json()) as {
      item: { title: string; source: string; status: string };
      conflicts: unknown[];
    };

    expect(body.item.title).toBe("Evening walk");
    expect(body.item.source).toBe("USER");
    expect(body.item.status).toBe("PLANNED");
  });

  it("refuses an activity with an invalid time", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/items", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: "2026-11-14",
        type: "HABIT",
        title: "Evening walk",
        startTime: "25:00",
        durationMinutes: 30,
      }),
    });

    expect(response.status).toBe(400);
  });

  it("completes an activity of the schedule", async () => {
    const context = createApp();
    const token = await signIn(context);

    const created = await context.app.request("/items", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: "2026-11-14",
        type: "HABIT",
        title: "Evening walk",
        startTime: "17:00",
        durationMinutes: 30,
      }),
    });

    const createdBody = (await created.json()) as { item: { id: string } };

    const response = await context.app.request(
      `/items/${encodeURIComponent(createdBody.item.id)}`,
      {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "COMPLETED" }),
      },
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as { item: { status: string } };

    expect(body.item.status).toBe("COMPLETED");
  });

  it("refuses to update an activity of another user", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request(
      "/items/sch_another-user_2026-11-14_WORKOUT",
      {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "COMPLETED" }),
      },
    );

    expect(response.status).toBe(404);
  });

  it("skips an activity and suggests another moment", async () => {
    const context = createApp();
    const token = await signIn(context);

    const created = await context.app.request("/items", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: "2026-11-14",
        type: "HABIT",
        title: "Evening walk",
        startTime: "17:00",
        durationMinutes: 30,
      }),
    });

    const createdBody = (await created.json()) as { item: { id: string } };

    const response = await context.app.request(
      `/items/${encodeURIComponent(createdBody.item.id)}/skip`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: "BUSY" }),
      },
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      item: { status: string };
      suggestion: { startTime: string } | null;
    };

    expect(body.item.status).toBe("SKIPPED");
    expect(body.suggestion?.startTime).toBeTruthy();
  });

  it("moves an activity to another day", async () => {
    const context = createApp();
    const token = await signIn(context);

    const created = await context.app.request("/items", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: "2026-11-14",
        type: "HABIT",
        title: "Evening walk",
        startTime: "17:00",
        durationMinutes: 30,
      }),
    });

    const createdBody = (await created.json()) as { item: { id: string } };

    const response = await context.app.request(
      `/items/${encodeURIComponent(createdBody.item.id)}/move`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ date: "2026-11-15", startTime: "09:00" }),
      },
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      item: { date: string; startTime: string; status: string };
    };

    expect(body.item.date).toBe("2026-11-15");
    expect(body.item.startTime).toBe("09:00");
    expect(body.item.status).toBe("RESCHEDULED");
  });

  it("never moves a locked activity", async () => {
    const context = createApp();
    const token = await signIn(context);

    const created = await context.app.request("/items", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: "2026-11-14",
        type: "OTHER",
        title: "Gym",
        startTime: "17:00",
        durationMinutes: 60,
        isLocked: true,
      }),
    });

    const createdBody = (await created.json()) as { item: { id: string } };

    const response = await context.app.request(
      `/items/${encodeURIComponent(createdBody.item.id)}/move`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ date: "2026-11-15", startTime: "09:00" }),
      },
    );

    expect(response.status).toBe(409);
  });

  it("keeps the plan without a model and without a wording", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      items: { id: string; explanation: string | null }[];
    };

    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items.every((item) => item.explanation === null)).toBe(true);
  });

  it("stores the wording of the model without changing the plan", async () => {
    const calls: ScheduleAiContext[] = [];

    const provider: ScheduleAiProvider = {
      rewrite: async (context) => {
        calls.push(context);

        return { explanation: "Buổi tối là khung giờ bạn thường tập." };
      },
    };

    const context = createApp(provider);
    const token = await signIn(context);

    const response = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      items: { id: string; startTime: string; explanation: string | null }[];
    };

    expect(body.items.length).toBeGreaterThan(0);
    expect(calls.length).toBe(body.items.length);

    for (const item of body.items) {
      expect(item.explanation).toBe(
        "Buổi tối là khung giờ bạn thường tập.",
      );
    }
  });

  it("keeps the plan of the engine when the quota of the wording is exhausted", async () => {
    // The Free plan carries one AI wording per week, and a day has several
    // activities: the second reservation is refused. The refusal used to
    // escape the wording and fail the whole day, so the Plan of a Free user
    // showed "Không tải được lịch" instead of the plan of the engine.
    let granted = 0;
    const guard = {
      reserve: async () => {
        if (granted >= 1) {
          throw subscriptionErrors.quotaExceeded("AI_SCHEDULE");
        }

        granted += 1;

        return {
          feature: "AI_SCHEDULE",
          commit: async () => undefined,
          release: async () => undefined,
        };
      },
    } as unknown as FeatureGuard;

    const context = createApp(
      { rewrite: async () => ({ explanation: "Một câu giải thích." }) },
      guard,
    );
    const token = await signIn(context);

    const today = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });
    const week = await context.app.request("/week", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(today.status).toBe(200);
    expect(week.status).toBe(200);

    const body = (await today.json()) as {
      items: { explanation: string | null }[];
    };

    expect(body.items.length).toBeGreaterThan(1);
    // The one granted wording is kept; the refused ones fall back to the
    // reason of the engine, which the client renders.
    expect(body.items.filter((item) => item.explanation !== null).length).toBe(1);
  });

  it("never lets the model change a time of the plan", async () => {
    const context = createApp({
      rewrite: async () => ({ explanation: "Một câu bất kỳ." }),
    });
    const token = await signIn(context);

    const withoutModel = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const withoutModelBody = (await withoutModel.json()) as {
      items: { id: string; startTime: string; endTime: string }[];
    };

    const other = createApp();
    const otherToken = await signIn(other);

    const withModel = await other.app.request("/today", {
      headers: { authorization: `Bearer ${otherToken}` },
    });

    const withModelBody = (await withModel.json()) as {
      items: { id: string; startTime: string; endTime: string }[];
    };

    expect(
      withModelBody.items.map((item) => [item.startTime, item.endTime]),
    ).toEqual(
      withoutModelBody.items.map((item) => [item.startTime, item.endTime]),
    );
  });

  it("keeps the plan when the model answers something invalid", async () => {
    const context = createApp({
      rewrite: async () => null,
    });
    const token = await signIn(context);

    const response = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: { explanation: string | null }[];
    };

    expect(body.items.every((item) => item.explanation === null)).toBe(true);
  });
});
