import { buildCompactPrompt } from "@aivo/ai";
import type { NutritionSummary } from "@aivo/types";
import { z } from "zod";

import type { AiModelRouter } from "../../ai/ai.router";

/**
 * The estimate of the nutrition of a food the curated library does not know.
 *
 * It is the last step of the scan, and the only one where a model writes a
 * number: the product owner decided that an unknown dish gets an estimate
 * instead of zero calories (2026-11-18). The estimate is therefore guarded:
 *
 * - it runs only for the foods found neither in the curated library nor in
 *   the estimates already stored;
 * - one request covers every unknown food of a photo;
 * - an implausible estimate is dropped;
 * - a kept estimate is stored once, shared by every user, and always shown as
 *   an estimate the user confirms (`AI_ESTIMATED`, `NEEDS_REVIEW`).
 */

/** A food to estimate. */
export type FoodToEstimate = {
  name: string;
  localName: string | null;
};

/** The estimate of one food. */
export type FoodNutritionEstimate = {
  /** The name the estimate belongs to, as it was asked. */
  name: string;
  /** The nutrition of 100 grams. */
  per100g: NutritionSummary;
  /** The weight of a normal serving, in grams. */
  typicalServingGrams: number;
};

/** The estimator of the nutrition of unknown foods. */
export interface FoodNutritionEstimator {
  /**
   * Estimate the nutrition of the foods.
   *
   * @returns The plausible estimates, or `null` when the model is
   * unavailable. A food without a plausible estimate is left out.
   */
  estimate(
    foods: FoodToEstimate[],
    /** The owner of the request, for the usage log. Never sent to a model. */
    userId?: string | null,
  ): Promise<FoodNutritionEstimate[] | null>;
}

/** The largest number of foods of one request. */
export const MAX_FOODS_PER_ESTIMATE = 8;

/**
 * Check that an estimate could describe a real food.
 *
 * A model can answer with numbers that no food has. The energy of a food is
 * close to 4 kcal per gram of protein and of carbohydrate and 9 per gram of
 * fat, so an estimate whose energy is far from its macronutrients is
 * dropped, like one above the energy of pure fat.
 */
export function isPlausibleEstimate(estimate: FoodNutritionEstimate): boolean {
  const { calories, protein, carbohydrates, fat, fiber } = estimate.per100g;
  const values = [calories, protein, carbohydrates, fat, fiber];

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return false;
  }
  if (calories > 900 || protein + carbohydrates + fat + fiber > 100) {
    return false;
  }
  if (estimate.typicalServingGrams <= 0 || estimate.typicalServingGrams > 1500) {
    return false;
  }

  const fromMacros = protein * 4 + carbohydrates * 4 + fat * 9;
  const tolerance = Math.max(40, calories * 0.25);

  return Math.abs(fromMacros - calories) <= tolerance;
}

/** The version of the prompt, recorded with the usage. */
export const FOOD_ESTIMATE_PROMPT_VERSION = "food-estimate-v1";

const answerSchema = z.object({
  foods: z
    .array(
      z.object({
        n: z.number().int().min(1),
        kcal: z.number(),
        protein: z.number(),
        carbs: z.number(),
        fat: z.number(),
        fiber: z.number(),
        servingGrams: z.number(),
      }),
    )
    .max(MAX_FOODS_PER_ESTIMATE),
});

type EstimateAnswer = z.infer<typeof answerSchema>;

const ANSWER_JSON_SCHEMA = {
  type: "object",
  properties: {
    foods: {
      type: "array",
      items: {
        type: "object",
        properties: {
          n: { type: "integer" },
          kcal: { type: "number" },
          protein: { type: "number" },
          carbs: { type: "number" },
          fat: { type: "number" },
          fiber: { type: "number" },
          servingGrams: { type: "number" },
        },
        required: ["n", "kcal", "protein", "carbs", "fat", "fiber", "servingGrams"],
        additionalProperties: false,
      },
    },
  },
  required: ["foods"],
  additionalProperties: false,
} as const;

/**
 * Build the prompt of an estimate.
 *
 * The foods travel as `[n, name, localName]`, the shortest form the model
 * still reads reliably.
 */
export function buildFoodEstimatePrompt(foods: FoodToEstimate[]): {
  system: string;
  user: string;
} {
  return buildCompactPrompt({
    role: "nutrition estimator",
    task: "For each food n give typical values per 100 g and a typical serving in grams. foods=[n,name,localName]",
    rules: [
      "This is the one task where you give numbers: typical Vietnamese recipes, grams per 100 g.",
    ],
    facts: {
      foods: foods.map((food, index) => [index + 1, food.name, food.localName]),
    },
    locale: "en",
  });
}

/**
 * The estimator backed by the router.
 */
export class CloudflareFoodNutritionEstimator implements FoodNutritionEstimator {
  constructor(private readonly router: AiModelRouter) {}

  async estimate(
    foods: FoodToEstimate[],
    userId?: string | null,
  ): Promise<FoodNutritionEstimate[] | null> {
    const asked = foods.slice(0, MAX_FOODS_PER_ESTIMATE);

    if (asked.length === 0) {
      return [];
    }

    const prompt = buildFoodEstimatePrompt(asked);

    const result = await this.router.run<EstimateAnswer>({
      feature: "NUTRITION",
      task: "FOOD_TEXT_RECOGNITION",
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
      promptVersion: FOOD_ESTIMATE_PROMPT_VERSION,
      userId: userId ?? null,
    });

    if (!result.success || !result.data) {
      return null;
    }

    const estimates: FoodNutritionEstimate[] = [];
    const seen = new Set<number>();

    for (const food of result.data.foods) {
      const asked_ = asked[food.n - 1];
      if (!asked_ || seen.has(food.n)) {
        continue;
      }
      seen.add(food.n);

      const estimate: FoodNutritionEstimate = {
        name: asked_.localName ?? asked_.name,
        per100g: {
          calories: Math.round(food.kcal),
          protein: round1(food.protein),
          carbohydrates: round1(food.carbs),
          fat: round1(food.fat),
          fiber: round1(food.fiber),
        },
        typicalServingGrams: Math.round(food.servingGrams),
      };

      if (isPlausibleEstimate(estimate)) {
        estimates.push(estimate);
      }
    }

    return estimates;
  }
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
