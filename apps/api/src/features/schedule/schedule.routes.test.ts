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
  ScheduleAiProvider,
  ScheduleDayAiContext,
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

  it("resolves the conflicts of a day without a model", async () => {
    const context = createApp();
    const token = await signIn(context);

    /*
     * Two activities share the same moment, so the day carries a conflict
     * the engine has to clear. The clock moves between the two creations,
     * because the identifier of an activity holds the moment it was created
     * at.
     */
    for (const title of ["Gym", "Walk"]) {
      const created = await context.app.request("/items", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: "2026-11-14",
          type: "OTHER",
          title,
          startTime: "17:00",
          durationMinutes: 30,
        }),
      });

      expect(created.status).toBe(201);

      context.clock.advance(1000);
    }

    const response = await context.app.request("/conflicts/resolve", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ date: "2026-11-14" }),
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      day: {
        items: { id: string; startTime: string }[];
        conflicts: unknown[];
      };
      movedItems: number;
      remainingConflicts: unknown[];
    };

    // The conflict is gone and the day says so.
    expect(body.day.conflicts).toEqual([]);
    expect(body.remainingConflicts).toEqual([]);
    expect(body.movedItems).toBeGreaterThan(0);

    // The two activities never share their moment anymore.
    const starts = body.day.items.map((item) => item.startTime);

    expect(new Set(starts).size).toBe(starts.length);
  });

  it("refuses a resolution without a day", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/conflicts/resolve", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  it("refuses a resolution when the quota of the adaptive plan is exhausted", async () => {
    // The Free plan carries one adaptive resolution a week. A refusal must
    // be a billing decision the client can show, not an internal error.
    const guard = {
      reserve: async (_userId: string, feature: string) => {
        if (feature === "ADAPTIVE_SCHEDULE") {
          throw subscriptionErrors.quotaExceeded("ADAPTIVE_SCHEDULE");
        }

        return {
          feature,
          commit: async () => undefined,
          release: async () => undefined,
        };
      },
    } as unknown as FeatureGuard;

    const context = createApp(undefined, guard);
    const token = await signIn(context);

    const response = await context.app.request("/conflicts/resolve", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ date: "2026-11-14" }),
    });

    expect(response.status).toBe(402);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("BILLING_QUOTA_EXCEEDED");
  });

  it("gives the unit of the adaptive plan back when nothing moved", async () => {
    const events: string[] = [];
    const guard = {
      reserve: async (_userId: string, feature: string) => ({
        feature,
        commit: async () => {
          events.push(`commit:${feature}`);
        },
        release: async () => {
          events.push(`release:${feature}`);
        },
      }),
    } as unknown as FeatureGuard;

    const context = createApp(undefined, guard);
    const token = await signIn(context);

    // The day of the test has no conflict, so nothing moves.
    const response = await context.app.request("/conflicts/resolve", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ date: "2026-11-14" }),
    });

    expect(response.status).toBe(200);
    expect(events).toContain("release:ADAPTIVE_SCHEDULE");
  });

  it("refuses an unauthenticated resolution", async () => {
    const context = createApp();

    const response = await context.app.request("/conflicts/resolve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ date: "2026-11-14" }),
    });

    expect(response.status).toBe(401);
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

  it("writes the notes of the day with one request", async () => {
    const calls: ScheduleDayAiContext[] = [];

    const provider: ScheduleAiProvider = {
      explainDay: async (context) => {
        calls.push(context);

        return {
          notes: Object.fromEntries(
            context.items.map((item) => [item.id, "Buổi tối là khung giờ bạn thường tập."]),
          ),
        };
      },
    };

    const context = createApp(provider);
    const token = await signIn(context);

    const response = await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      items: {
        id: string;
        type: string;
        reason: string | null;
        explanation: string | null;
      }[];
    };

    const explained = body.items.filter((item) => item.explanation !== null);

    expect(calls).toHaveLength(1);
    expect(calls[0]!.items.length).toBeGreaterThan(0);
    expect(calls[0]!.items.length).toBeLessThanOrEqual(3);
    // Only the activities that matter get a note: a meal or a reminder is
    // explained by the reason of the engine, never by a paid model call.
    expect(
      calls[0]!.items.every((item) => ["WORKOUT", "RECOVERY"].includes(item.type)),
    ).toBe(true);
    expect(explained.map((item) => item.id).sort()).toEqual(
      calls[0]!.items.map((item) => item.id).sort(),
    );
    for (const item of explained) {
      expect(item.explanation).toBe("Buổi tối là khung giờ bạn thường tập.");
    }
  });

  it("never asks the model again for a day it already wrote", async () => {
    let calls = 0;
    const context = createApp({
      explainDay: async () => {
        calls += 1;
        return null;
      },
    });
    const token = await signIn(context);

    for (let index = 0; index < 3; index += 1) {
      await context.app.request("/today?explain=true", {
        headers: { authorization: `Bearer ${token}` },
      });
    }

    expect(calls).toBe(1);
  });

  it("never asks the model for the days of the week", async () => {
    let calls = 0;
    const context = createApp({
      explainDay: async () => {
        calls += 1;
        return null;
      },
    });
    const token = await signIn(context);

    const week = await context.app.request("/week", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(week.status).toBe(200);
    expect(calls).toBe(0);

    // Today is still written once, when the user opens it.
    await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(calls).toBe(1);
  });

  it("returns the plan before the notes when the Worker can wait", async () => {
    const tasks: Promise<unknown>[] = [];
    const executionCtx = {
      waitUntil: (task: Promise<unknown>) => {
        tasks.push(task);
      },
      passThroughOnException: () => undefined,
      props: {},
    };

    const context = createApp({
      explainDay: async (day) => ({
        notes: Object.fromEntries(day.items.map((item) => [item.id, "Một ghi chú."])),
      }),
    });
    const token = await signIn(context);

    const first = await context.app.request(
      "/today?explain=true",
      { headers: { authorization: `Bearer ${token}` } },
      undefined,
      executionCtx,
    );
    const firstBody = (await first.json()) as {
      items: { explanation: string | null }[];
    };

    expect(first.status).toBe(200);
    expect(firstBody.items.every((item) => item.explanation === null)).toBe(true);
    expect(tasks).toHaveLength(1);

    await Promise.all(tasks);

    const second = await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });
    const secondBody = (await second.json()) as {
      items: { explanation: string | null }[];
    };

    expect(secondBody.items.some((item) => item.explanation === "Một ghi chú.")).toBe(true);
  });

  it("reserves one unit of the quota for the whole day", async () => {
    const reservations: string[] = [];
    const guard = {
      reserve: async (_userId: string, feature: string) => {
        reservations.push(feature);

        return {
          feature,
          commit: async () => undefined,
          release: async () => undefined,
        };
      },
    } as unknown as FeatureGuard;

    const context = createApp(
      {
        explainDay: async (day) => ({
          notes: Object.fromEntries(day.items.map((item) => [item.id, "Ghi chú."])),
        }),
      },
      guard,
    );
    const token = await signIn(context);

    await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(reservations).toEqual(["AI_SCHEDULE"]);
  });

  it("gives the unit back when the model writes nothing", async () => {
    const events: string[] = [];
    const guard = {
      reserve: async (_userId: string, feature: string) => ({
        feature,
        commit: async () => {
          events.push("commit");
        },
        release: async () => {
          events.push("release");
        },
      }),
    } as unknown as FeatureGuard;

    const context = createApp({ explainDay: async () => null }, guard);
    const token = await signIn(context);

    await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(events).toEqual(["release"]);
  });

  it("keeps the plan of the engine when the quota of the notes is exhausted", async () => {
    // The Free plan carries one AI note a week. A refusal must leave the
    // plan of the engine in place instead of failing the day.
    const guard = {
      reserve: async () => {
        throw subscriptionErrors.quotaExceeded("AI_SCHEDULE");
      },
    } as unknown as FeatureGuard;

    let calls = 0;
    const context = createApp(
      {
        explainDay: async () => {
          calls += 1;
          return null;
        },
      },
      guard,
    );
    const token = await signIn(context);

    const today = await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(today.status).toBe(200);
    expect(calls).toBe(0);

    const body = (await today.json()) as {
      items: { explanation: string | null }[];
    };

    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items.every((item) => item.explanation === null)).toBe(true);
  });

  it("never lets the model change a time of the plan", async () => {
    const context = createApp({
      explainDay: async (day) => ({
        notes: Object.fromEntries(day.items.map((item) => [item.id, "Một câu bất kỳ."])),
      }),
    });
    const token = await signIn(context);

    const withoutModel = await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });

    const withoutModelBody = (await withoutModel.json()) as {
      items: { id: string; startTime: string; endTime: string }[];
    };

    const other = createApp();
    const otherToken = await signIn(other);

    const withModel = await other.app.request("/today?explain=true", {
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
      explainDay: async () => null,
    });
    const token = await signIn(context);

    const response = await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: { explanation: string | null }[];
    };

    expect(body.items.every((item) => item.explanation === null)).toBe(true);
  });
});

describe("the notes of the Schedule screen", () => {
  it("never asks the model for a day read by another screen", async () => {
    let calls = 0;
    const context = createApp({
      explainDay: async () => {
        calls += 1;
        return null;
      },
    });
    const token = await signIn(context);

    await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });
    await context.app.request("/today?explain=false", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(calls).toBe(0);

    await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });
    await context.app.request("/today?explain=true", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(calls).toBe(1);
  });
});

type DayItem = {
  id: string;
  type: string;
  status: string;
  metadata: Record<string, unknown> | null;
};

async function weekWorkout(
  context: ReturnType<typeof createApp>,
  token: string,
): Promise<{ date: string; item: DayItem }> {
  const response = await context.app.request("/week", {
    headers: { authorization: `Bearer ${token}` },
  });
  const body = (await response.json()) as {
    days: { date: string; items: DayItem[] }[];
  };
  for (const day of body.days) {
    const item = day.items.find((candidate) => candidate.type === "WORKOUT");
    if (item) {
      return { date: day.date, item };
    }
  }
  throw new Error("The week holds no workout.");
}

describe("the sessions of the schedule", () => {
  it("lists the exercises and the calories of a workout", async () => {
    const context = createApp();
    const token = await signIn(context);

    const { item } = await weekWorkout(context, token);
    const session = item.metadata?.["session"] as {
      exercises: { exerciseId: string; minutes: number }[];
    };

    expect(session.exercises.length).toBeGreaterThan(0);
    expect("caloriesBurned" in (item.metadata ?? {})).toBe(true);
  });

  it("builds the workout from the template of the program", async () => {
    const context = createApp();
    const token = await signIn(context);

    const { item } = await weekWorkout(context, token);
    const session = item.metadata?.["session"] as {
      exercises: { exerciseId: string }[];
    };

    // The template of the full body starts with the squat, and the engine
    // never prescribes an exercise the user cannot perform.
    expect(session.exercises[0]?.exerciseId).toBe("SQUAT");
  });

  it("replaces a workout skipped for tiredness with a recovery session", async () => {
    const context = createApp();
    const token = await signIn(context);
    const { date, item } = await weekWorkout(context, token);

    const response = await context.app.request(
      `/items/${encodeURIComponent(item.id)}/skip`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: "TIRED" }),
      },
    );
    expect(response.status).toBe(200);

    const week = await context.app.request(`/week?from=${date}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    const body = (await week.json()) as {
      days: { date: string; items: DayItem[] }[];
    };
    const day = body.days.find((entry) => entry.date === date)!;

    expect(day.items.find((entry) => entry.id === item.id)?.status).toBe("SKIPPED");
    const recovery = day.items.find(
      (entry) => entry.type === "RECOVERY" && entry.metadata?.["replaces"] === item.id,
    );
    expect(recovery?.status).toBe("PLANNED");
  });

  it("remembers the sore muscles of a workout skipped for soreness", async () => {
    const context = createApp();
    const token = await signIn(context);
    const { item } = await weekWorkout(context, token);

    const response = await context.app.request(
      `/items/${encodeURIComponent(item.id)}/skip`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: "SORE" }),
      },
    );
    const body = (await response.json()) as { item: DayItem };

    expect(body.item.metadata?.["soreFamilies"]).toEqual(expect.any(Array));
    expect((body.item.metadata?.["soreFamilies"] as string[]).length).toBeGreaterThan(0);
  });

  it("swaps an exercise of a workout", async () => {
    const context = createApp();
    const token = await signIn(context);
    const { item } = await weekWorkout(context, token);
    const session = item.metadata?.["session"] as {
      exercises: { exerciseId: string }[];
    };
    const first = session.exercises[0]!.exerciseId;

    const response = await context.app.request(
      `/items/${encodeURIComponent(item.id)}/swap-exercise`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ exerciseId: first }),
      },
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as { item: DayItem };
    const swapped = body.item.metadata?.["session"] as {
      exercises: { exerciseId: string }[];
    };
    expect(swapped.exercises[0]!.exerciseId).not.toBe(first);
  });

  it("refuses to swap an exercise the workout does not hold", async () => {
    const context = createApp();
    const token = await signIn(context);
    const { item } = await weekWorkout(context, token);
    const session = item.metadata?.["session"] as {
      exercises: { exerciseId: string }[];
    };
    const held = new Set(session.exercises.map((entry) => entry.exerciseId));
    const absent = ["SQUAT", "PUSH_UP", "BICEP_CURL", "LUNGE", "SHOULDER_PRESS", "PLANK"].find(
      (id) => !held.has(id),
    );

    const response = await context.app.request(
      `/items/${encodeURIComponent(item.id)}/swap-exercise`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ exerciseId: absent }),
      },
    );

    expect(response.status).toBe(400);
  });
});
