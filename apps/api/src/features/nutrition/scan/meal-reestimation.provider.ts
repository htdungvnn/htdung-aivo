import { z } from "zod";

import type { NutritionSummary } from "@aivo/types";

import type { AiModelRouter } from "../../ai/ai.router";
import type { FoodImage } from "./food-vision.provider";

/**
 * The recalculation of the nutrition of a meal from its photo.
 *
 * The product owner decided that the photo of a meal is the input of the
 * nutrition of the report (2026-11-20). The model reads the photo again and
 * gives the nutrition of the foods it sees.
 *
 * This is the second place of the product where a model writes a number, and
 * it is guarded like the first one:
 *
 * - it runs once per meal, when the meal is logged, and never again;
 * - it is a paid feature, so it never runs for a Free user;
 * - an implausible answer is dropped and the curated nutrition is kept;
 * - the answer never replaces the nutrition of the meal: it is stored next to
 *   it and is always shown as an estimate.
 */

/** The estimate of one food of the photo. */
export type ReestimatedFood = {
  /** The nutrition of 100 grams of the food. */
  per100g: NutritionSummary;
  /** The weight of the portion on the photo, in grams. */
  portionGrams: number;
};

/**
 * The recalculator of the nutrition of a meal.
 */
export interface MealNutritionReestimator {
  /**
   * Recalculate the nutrition of the foods of a photo.
   *
   * @returns The plausible estimates, or `null` when the model is
   * unavailable. An empty array means the model found no food it could
   * estimate.
   */
  reestimate(
    image: FoodImage,
    /** The owner of the request, for the usage log. Never sent to a model. */
    userId?: string | null,
  ): Promise<ReestimatedFood[] | null>;
}

/**
 * Check that an estimate could describe a real food.
 *
 * The check is the one of the scan: the energy of a food is close to 4 kcal
 * per gram of protein and of carbohydrate and 9 per gram of fat, so an
 * estimate whose energy is far from its macronutrients is dropped, like one
 * above the energy of pure fat.
 */
export function isPlausibleReestimation(estimate: ReestimatedFood): boolean {
  const { calories, protein, carbohydrates, fat, fiber } = estimate.per100g;
  const values = [calories, protein, carbohydrates, fat, fiber];

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return false;
  }
  if (calories > 900 || protein + carbohydrates + fat + fiber > 100) {
    return false;
  }
  if (estimate.portionGrams <= 0 || estimate.portionGrams > 1500) {
    return false;
  }

  const fromMacros = protein * 4 + carbohydrates * 4 + fat * 9;
  const tolerance = Math.max(40, calories * 0.25);

  return Math.abs(fromMacros - calories) <= tolerance;
}

/** The version of the prompt, recorded with the usage. */
export const REESTIMATION_PROMPT_VERSION = "food-reestimation-v1";

const answerSchema = z.object({
  foods: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        kcal: z.number(),
        protein: z.number(),
        carbs: z.number(),
        fat: z.number(),
        fiber: z.number(),
        portionGrams: z.number(),
      }),
    )
    .max(12),
});

type ReestimationAnswer = z.infer<typeof answerSchema>;

const ANSWER_JSON_SCHEMA = {
  type: "object",
  properties: {
    foods: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          kcal: { type: "number" },
          protein: { type: "number" },
          carbs: { type: "number" },
          fat: { type: "number" },
          fiber: { type: "number" },
          portionGrams: { type: "number" },
        },
        required: [
          "name",
          "kcal",
          "protein",
          "carbs",
          "fat",
          "fiber",
          "portionGrams",
        ],
        additionalProperties: false,
      },
    },
  },
  required: ["foods"],
  additionalProperties: false,
} as const;

/**
 * The prompt of the recalculation.
 *
 * The prompt asks for the nutrition per 100 grams and the weight of the
 * portion, so the numbers can be checked against the macronutrients and the
 * portion can be scaled.
 */
export const REESTIMATION_PROMPT =
  "For each food you see, give the nutrition per 100 g and the weight of the portion on the photo in grams. Use typical Vietnamese recipes. JSON only.";

/**
 * The recalculator backed by the router.
 */
export class CloudflareMealNutritionReestimator
  implements MealNutritionReestimator
{
  constructor(private readonly router: AiModelRouter) {}

  async reestimate(
    image: FoodImage,
    userId?: string | null,
  ): Promise<ReestimatedFood[] | null> {
    const result = await this.router.run<ReestimationAnswer>({
      feature: "NUTRITION",
      task: "FOOD_IMAGE_REESTIMATION",
      complexity: "MEDIUM",
      capabilities: ["VISION", "JSON"],
      latency: "NORMAL",
      quality: "NORMAL",
      messages: [
        { role: "system", content: REESTIMATION_PROMPT },
        { role: "user", content: "Estimate the nutrition of this meal." },
      ],
      promptVersion: REESTIMATION_PROMPT_VERSION,
      userId: userId ?? null,
      image: {
        base64: image.imageBase64,
        mediaType: image.mediaType,
      },
      jsonSchema: ANSWER_JSON_SCHEMA,
      schema: answerSchema,
      accept: (answer) => answer.foods.length > 0,
    });

    if (!result.success || !result.data) {
      return null;
    }

    const estimates: ReestimatedFood[] = [];

    for (const food of result.data.foods) {
      const estimate: ReestimatedFood = {
        per100g: {
          calories: Math.round(food.kcal),
          protein: round1(food.protein),
          carbohydrates: round1(food.carbs),
          fat: round1(food.fat),
          fiber: round1(food.fiber),
        },
        portionGrams: Math.round(food.portionGrams),
      };

      if (isPlausibleReestimation(estimate)) {
        estimates.push(estimate);
      }
    }

    return estimates;
  }
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
