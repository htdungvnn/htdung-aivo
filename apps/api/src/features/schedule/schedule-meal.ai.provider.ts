import { buildCompactPrompt } from "@aivo/ai";
import { z } from "zod";

import type { AiModelRouter } from "../ai/ai.router";

/**
 * A new dish for a meal slot, written by a model.
 *
 * The model is the last resort of a swap: it runs only when every dish of the
 * curated library and every dish already stored for the slot was offered to
 * the user. The dish it writes is checked, stored once and shared by every
 * user, so the same gap is never paid for twice.
 *
 * Like the estimate of an unknown food, this is a number a model writes, by
 * decision of the product owner (2026-11-18). It is shown as an estimate.
 */

/** The dish the model wrote, one portion. */
export type ScheduleNewMeal = {
  name: string;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
};

/** The provider of a new dish. */
export interface ScheduleMealAiProvider {
  /**
   * Write one new dish for a slot.
   *
   * @returns The dish, or `null` when the model is unavailable.
   */
  newMeal(input: {
    slot: "BREAKFAST" | "LUNCH" | "DINNER";
    targetCalories: number;
    targetProteinGrams: number;
    /** The dishes the user already saw: the new one must differ. */
    avoid: string[];
    /** The allergens and the diet of the user. */
    restrictions: string[];
    locale: "vi" | "en";
    /** The owner of the request, for the usage log. Never sent to a model. */
    userId?: string | null;
  }): Promise<ScheduleNewMeal | null>;
}

/**
 * Check that a dish could be one portion of a real meal.
 *
 * Between 100 and 1,500 kcal, no negative value, and an energy within 25 %
 * (at least 60 kcal) of 4 × protein + 4 × carbohydrates + 9 × fat.
 */
export function isPlausibleMeal(meal: ScheduleNewMeal): boolean {
  const values = [meal.calories, meal.protein, meal.carbohydrates, meal.fat];

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return false;
  }
  if (meal.calories < 100 || meal.calories > 1500 || meal.name.trim().length < 2) {
    return false;
  }

  const fromMacros = meal.protein * 4 + meal.carbohydrates * 4 + meal.fat * 9;

  return Math.abs(fromMacros - meal.calories) <= Math.max(60, meal.calories * 0.25);
}

/** The version of the prompt, recorded with the usage. */
export const SCHEDULE_MEAL_PROMPT_VERSION = "schedule-meal-v1";

const answerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});

const ANSWER_JSON_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    kcal: { type: "number" },
    protein: { type: "number" },
    carbs: { type: "number" },
    fat: { type: "number" },
  },
  required: ["name", "kcal", "protein", "carbs", "fat"],
  additionalProperties: false,
} as const;

/** The longest list of dishes to avoid the prompt carries. */
const MAX_AVOID = 12;

export class CloudflareScheduleMealAiProvider implements ScheduleMealAiProvider {
  constructor(private readonly router: AiModelRouter) {}

  async newMeal(
    input: Parameters<ScheduleMealAiProvider["newMeal"]>[0],
  ): Promise<ScheduleNewMeal | null> {
    const prompt = buildCompactPrompt({
      role: "meal planner",
      task: "Suggest 1 common Vietnamese home dish for the slot, near the target, not in avoid. Give 1 portion.",
      rules: [
        "This task gives numbers: typical values of 1 portion. Respect restrictions.",
      ],
      facts: {
        slot: input.slot,
        kcal: input.targetCalories,
        protein: input.targetProteinGrams,
        avoid: input.avoid.slice(-MAX_AVOID),
        restrictions: input.restrictions,
      },
      locale: input.locale,
    });

    const result = await this.router.run<z.infer<typeof answerSchema>>({
      feature: "NUTRITION",
      task: "MEAL_RECOMMENDATION",
      complexity: "LOW",
      capabilities: ["TEXT", "JSON"],
      latency: "NORMAL",
      quality: "LOW",
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
      jsonSchema: ANSWER_JSON_SCHEMA,
      schema: answerSchema,
      promptVersion: SCHEDULE_MEAL_PROMPT_VERSION,
      userId: input.userId ?? null,
    });

    if (!result.success || !result.data) {
      return null;
    }

    return {
      name: result.data.name,
      calories: Math.round(result.data.kcal),
      protein: Math.round(result.data.protein),
      carbohydrates: Math.round(result.data.carbs),
      fat: Math.round(result.data.fat),
    };
  }
}
