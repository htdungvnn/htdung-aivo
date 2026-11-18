import {
  estimateAiTokens,
  resolveAiPromptBudget,
  type AiFeature,
} from "@aivo/ai";
import { describe, expect, it } from "vitest";

import { CloudflareCoachChatAiProvider } from "../coach/chat.ai.provider";
import { CloudflareNutritionVisionProvider } from "../nutrition/scan/cloudflare-vision.provider";
import { CloudflareFoodNutritionEstimator } from "../nutrition/scan/food-estimate.provider";
import { CloudflareScheduleAiProvider } from "../schedule/schedule.ai.provider";
import { resolveAiConfig } from "./ai.config";
import { createAiRouter } from "./ai.router";

/**
 * The prompt budget of every feature that calls a model.
 *
 * Every prompt is measured against the budget of its task: a prompt that
 * grows past it, a fact that travels as `null` or an answer that is not
 * capped is a regression of the cost of AIVO.
 */

type Call = {
  model: string;
  input: {
    messages: { role: string; content: string }[];
    max_tokens?: number;
  };
};

function createRouter() {
  const calls: Call[] = [];

  const ai = {
    async run(model: string, input: Call["input"]) {
      calls.push({ model, input });
      // An unusable answer, so the provider falls back. Only the prompt of
      // the first attempt is measured.
      return { response: "" };
    },
  };

  const router = createAiRouter({
    ai: ai as unknown as Ai,
    config: resolveAiConfig({}),
    now: () => new Date("2026-11-18T03:00:00.000Z"),
  });

  return { router, calls };
}

function inputTokens(call: Call): number {
  return call.input.messages.reduce(
    (total, message) => total + estimateAiTokens(message.content),
    0,
  );
}

function expectWithinBudget(call: Call | undefined, feature: AiFeature, task: string) {
  expect(call).toBeDefined();
  const budget = resolveAiPromptBudget(feature, task)!;

  expect(inputTokens(call!)).toBeLessThanOrEqual(budget.maxInputTokens);
  expect(call!.input.max_tokens).toBe(budget.maxOutputTokens);

  const user = call!.input.messages
    .filter((message) => message.role !== "system")
    .map((message) => message.content)
    .join("\n");
  // An empty value is never paid for.
  expect(user).not.toContain(":null");
  expect(user).not.toContain(":[]");
}

describe("the prompt budgets of the features", () => {
  it("keeps the notes of a day inside the budget", async () => {
    const { router, calls } = createRouter();

    await new CloudflareScheduleAiProvider(router).explainDay({
      date: "2026-11-18",
      recovery: "LOW",
      workoutsPerWeek: 4,
      preferredWorkoutTime: "EVENING",
      items: [
        { id: "sch_user_2026-11-18_WORKOUT", type: "WORKOUT", startTime: "18:30", durationMinutes: 45, reason: "PREFERRED_WINDOW" },
        { id: "sch_user_2026-11-18_RECOVERY", type: "RECOVERY", startTime: "21:00", durationMinutes: 15, reason: "RECOVERY_ADJUSTED" },
        { id: "sch_user_2026-11-18_WALK", type: "WORKOUT", startTime: "07:00", durationMinutes: 20, reason: "PLAN_TARGET" },
      ],
      // The worst case of the day: three slots with three options each.
      meals: ["BREAKFAST", "LUNCH", "DINNER"].map((slot) => ({
        itemId: `sch_user_2026-11-18_MEAL_${slot}`,
        slot,
        options: [
          { mealId: "meal-com-ga-xoi-mo", name: "Cơm gà xối mỡ", calories: 650, protein: 38 },
          { mealId: "meal-bun-cha-ha-noi", name: "Bún chả Hà Nội", calories: 600, protein: 30 },
          { mealId: "meal-canh-chua-ca", name: "Canh chua cá lóc", calories: 500, protein: 35 },
        ],
      })),
      locale: "vi",
    });

    expectWithinBudget(calls[0], "SCHEDULE", "EXPLANATION");
    // The identifiers of the activities never reach the model.
    expect(JSON.stringify(calls[0]!.input.messages)).not.toContain("sch_user");
  });

  it("keeps a long conversation inside the budget", async () => {
    const { router, calls } = createRouter();

    await new CloudflareCoachChatAiProvider(router).answer({
      question: `Hôm nay mình nên ăn gì để giảm cân? ${"Mình rất bận. ".repeat(80)}`,
      history: Array.from({ length: 20 }, (_, index) => ({
        role: index % 2 === 0 ? ("user" as const) : ("coach" as const),
        content: `Tin nhắn ${index}. ${"Nội dung dài của cuộc trò chuyện. ".repeat(40)}`,
      })),
      context: {
        goal: "LOSE_WEIGHT",
        weightKg: 72.35,
        heightCm: 170,
        readiness: null,
        readinessScore: null,
        sessionsLastWeek: 3,
        minutesLastWeek: 120,
        consumedCalories: null,
        calorieTarget: 1900,
        consumedProteinGrams: null,
        proteinTargetGrams: 110,
        locale: "vi",
      },
    });

    expectWithinBudget(calls[0], "COACH", "CHAT");
    // The most recent turn is kept, the oldest ones are dropped.
    const contents = calls[0]!.input.messages.map((message) => message.content);
    expect(contents.some((content) => content.startsWith("Tin nhắn 19."))).toBe(true);
    expect(contents.some((content) => content.startsWith("Tin nhắn 0."))).toBe(false);
  });

  it("keeps the estimate of 8 unknown foods inside the budget", async () => {
    const { router, calls } = createRouter();

    await new CloudflareFoodNutritionEstimator(router).estimate(
      Array.from({ length: 8 }, (_, index) => ({
        name: `regional dish number ${index}`,
        localName: `Món đặc sản vùng miền số ${index}`,
      })),
    );

    expectWithinBudget(calls[0], "NUTRITION", "FOOD_TEXT_RECOGNITION");
  });

  it("keeps the text of the photo analysis inside the budget", async () => {
    const { router, calls } = createRouter();

    await new CloudflareNutritionVisionProvider(router, {
      visionConfidenceThreshold: 0.75,
    } as never)
      .analyzeFoodImage({ imageBase64: "aGVsbG8=", mediaType: "image/jpeg" } as never)
      .catch(() => undefined);

    expectWithinBudget(calls[0], "NUTRITION", "FOOD_IMAGE_RECOGNITION");
  });
});
