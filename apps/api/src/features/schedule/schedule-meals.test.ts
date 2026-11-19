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

import { resolveScheduleConfig } from "./schedule.config";
import { createScheduleRoutes } from "./schedule.routes";
import type { ScheduleAiProvider } from "./schedule.ai.provider";
import type { ScheduleMealAiProvider } from "./schedule-meal.ai.provider";

/**
 * The meals of the schedule: the engine suggests a dish for every slot still
 * to come, the energy of the day is balanced, a dish is swapped from the data
 * first, and a model is asked for a new dish only when the data ran out.
 */

// 03:00 UTC is 10:00 in Ho Chi Minh City: breakfast (07:30) is over, lunch
// and dinner are still to come.
const NOW = new Date("2026-11-18T03:00:00.000Z");

function createApp(options: {
  aiProvider?: ScheduleAiProvider;
  mealAiProvider?: ScheduleMealAiProvider;
  now?: Date;
} = {}) {
  const clock = createClock(options.now ?? NOW);
  const authRepository = createMemoryAuthRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const nutritionRepository = createMemoryNutritionRepository();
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

  const app = createScheduleRoutes({
    config,
    authRepository,
    repository: createMemoryScheduleRepository(),
    onboardingRepository,
    missionRepository: createMemoryMissionRepository(),
    coachRepository: createMemoryCoachRepository(),
    bodyRepository: createMemoryBodyRepository(),
    nutritionRepository,
    aiProvider: options.aiProvider ?? null,
    mealAiProvider: options.mealAiProvider ?? null,
    scheduleConfig: resolveScheduleConfig({}),
    now: clock.now,
  });

  return { app, authApp, emailService, onboardingRepository, nutritionRepository };
}

async function signIn(context: ReturnType<typeof createApp>) {
  await context.authApp.request("/email/otp/request", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "meal@example.com" }),
  });

  const response = await context.authApp.request("/email/otp/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "meal@example.com",
      code: context.emailService.sent[0]!.code,
      client: "mobile",
    }),
  });

  const body = (await response.json()) as { token: string; user: { id: string } };

  await context.onboardingRepository.createInitialPlan({
    id: "plan-1",
    userId: body.user.id,
    data: {
      goal: "LOSE_FAT",
      nutrition: {
        dailyCalories: 1900,
        proteinGrams: 110,
        fatGrams: 53,
        carbohydrateGrams: 210,
      },
      training: { daysPerWeek: 3, sessionMinutes: 45, focus: ["STRENGTH"], weeklySplit: [] },
      movement: { dailySteps: 8000 },
      generatedAt: NOW.toISOString(),
    } as never,
    now: NOW.toISOString(),
  });

  return { token: body.token, userId: body.user.id };
}

type Item = {
  id: string;
  type: string;
  status: string;
  metadata: Record<string, unknown> | null;
};

type Suggestion = {
  mealId: string;
  name: string;
  calories: number;
  protein: number;
  source: string;
};

async function today(context: ReturnType<typeof createApp>, token: string, query = "") {
  const response = await context.app.request(`/today${query}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  return (await response.json()) as {
    items: Item[];
    energy?: {
      targetCalories: number | null;
      consumedCalories: number;
      burnedCalories: number | null;
      remainingCalories: number | null;
    } | null;
  };
}

function meals(items: Item[]) {
  return items.filter((item) => item.type === "MEAL");
}

function suggestionOf(item: Item): Suggestion | undefined {
  return item.metadata?.["suggestion"] as Suggestion | undefined;
}

async function swapMeal(context: ReturnType<typeof createApp>, token: string, id: string) {
  return context.app.request(`/items/${encodeURIComponent(id)}/swap-meal`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });
}

describe("the meals of the day", () => {
  it("suggests a dish for the slots still to come, not for the past ones", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const day = await today(context, token);
    const [breakfast, lunch, dinner] = meals(day.items);

    expect(suggestionOf(breakfast!)).toBeUndefined();
    expect(suggestionOf(lunch!)?.source).toBe("AIVO_CURATED");
    expect(suggestionOf(dinner!)?.source).toBe("AIVO_CURATED");
    expect(suggestionOf(lunch!)?.mealId).not.toBe(suggestionOf(dinner!)?.mealId);
  });

  it("never suggests a drink alone for a main meal, and a breakfast brings its share", async () => {
    // 22:00 UTC is 05:00 in Ho Chi Minh City: every slot is still to come.
    const context = createApp({ now: new Date("2026-11-17T22:00:00.000Z") });
    const { token } = await signIn(context);

    const day = await today(context, token);
    const slots = meals(day.items);

    expect(slots).toHaveLength(3);

    for (const slot of slots) {
      const suggestion = suggestionOf(slot)!;
      const target = slot.metadata!["targetCalories"] as number;

      expect(suggestion.mealId).not.toBe("meal-tra-chan");
      expect(suggestion.calories).toBeGreaterThanOrEqual(target * 0.5);
    }
  });

  it("balances the energy of the day", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.nutritionRepository.saveMeal({
      id: "meal-1",
      userId,
      type: "BREAKFAST",
      consumedAt: "2026-11-18T00:30:00.000Z",
      source: "MANUAL",
      scanId: null,
      nutrition: { calories: 450, protein: 20, carbohydrates: 60, fat: 12, fiber: 3 },
      foods: [],
      now: NOW.toISOString(),
    } as never);

    const day = await today(context, token);

    expect(day.energy).toMatchObject({
      targetCalories: 1900,
      consumedCalories: 450,
      remainingCalories: 1450,
    });
  });

  it("swaps a dish from the library first, without a model", async () => {
    let calls = 0;
    const context = createApp({
      mealAiProvider: {
        newMeal: async () => {
          calls += 1;
          return null;
        },
      },
    });
    const { token } = await signIn(context);

    const day = await today(context, token);
    const dinner = meals(day.items)[2]!;
    const before = suggestionOf(dinner)!;

    const response = await swapMeal(context, token, dinner.id);
    expect(response.status).toBe(200);

    const body = (await response.json()) as { item: Item };
    expect(suggestionOf(body.item)?.mealId).not.toBe(before.mealId);
    expect(calls).toBe(0);
  });

  it("asks a model for a new dish only when the data ran out, and stores it for everyone", async () => {
    let calls = 0;
    const context = createApp({
      mealAiProvider: {
        newMeal: async () => {
          calls += 1;
          return {
            name: "Gỏi cuốn tôm thịt",
            calories: 420,
            protein: 28,
            carbohydrates: 50,
            fat: 11,
          };
        },
      },
    });
    const { token } = await signIn(context);

    const day = await today(context, token);
    const dinner = meals(day.items)[2]!;

    // Swap until the library of the slot is exhausted.
    let last: Item = dinner;
    for (let index = 0; index < 60 && calls === 0; index += 1) {
      const response = await swapMeal(context, token, dinner.id);
      expect(response.status).toBe(200);
      last = ((await response.json()) as { item: Item }).item;
    }

    expect(calls).toBe(1);
    expect(suggestionOf(last)).toMatchObject({
      name: "Gỏi cuốn tôm thịt",
      source: "AI_ESTIMATED",
      calories: 420,
    });

    const stored = await context.nutritionRepository.listAiMeals("DINNER", 50);
    expect(stored.map((meal) => meal.name)).toContain("Gỏi cuốn tôm thịt");
  });

  it("refuses an implausible dish of the model", async () => {
    const context = createApp({
      mealAiProvider: {
        newMeal: async () => ({
          name: "Món lạ",
          calories: 5000,
          protein: 1,
          carbohydrates: 1,
          fat: 1,
        }),
      },
    });
    const { token } = await signIn(context);

    const day = await today(context, token);
    const dinner = meals(day.items)[2]!;

    let status = 200;
    for (let index = 0; index < 60 && status === 200; index += 1) {
      status = (await swapMeal(context, token, dinner.id)).status;
    }

    expect(status).toBe(409);
    expect(await context.nutritionRepository.listAiMeals("DINNER", 50)).toEqual([]);
  });

  it("refuses to swap an activity that is not a meal", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const day = await today(context, token);
    const other = day.items.find((item) => item.type !== "MEAL")!;

    expect((await swapMeal(context, token, other.id)).status).toBe(400);
  });
});

describe("the choice of the dishes by the model", () => {
  it("lets the model pick among the dishes of the engine, once a day", async () => {
    const calls: unknown[] = [];
    const context = createApp({
      aiProvider: {
        explainDay: async (dayContext) => {
          calls.push(dayContext);
          const slot = dayContext.meals![0]!;
          return {
            notes: {},
            meals: { [slot.itemId]: slot.options[1]!.mealId },
          };
        },
      },
    });
    const { token } = await signIn(context);

    const plain = await today(context, token);
    const lunch = meals(plain.items)[1]!;
    const shortlist = lunch.metadata?.["shortlist"] as { mealId: string }[];

    await today(context, token, "?explain=true");
    const after = await today(context, token, "?explain=true");

    expect(calls).toHaveLength(1);
    const picked = suggestionOf(meals(after.items)[1]!);
    expect(picked?.mealId).toBe(shortlist[1]!.mealId);
  });

  it("ignores a dish the engine did not offer", async () => {
    const context = createApp({
      aiProvider: {
        explainDay: async (dayContext) => ({
          notes: {},
          meals: { [dayContext.meals![0]!.itemId]: "meal-that-does-not-exist" },
        }),
      },
    });
    const { token } = await signIn(context);

    const plain = await today(context, token);
    const before = suggestionOf(meals(plain.items)[1]!);

    const after = await today(context, token, "?explain=true");

    expect(suggestionOf(meals(after.items)[1]!)?.mealId).toBe(before?.mealId);
  });
});
