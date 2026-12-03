import { z } from "zod";

import { ianaTimeZoneSchema } from "./timezone";

/**
 * The shared nutrition request validation.
 *
 * The API validates every request with these schemas; the clients use the same
 * schemas so that a value the client accepts is a value the server accepts
 * too. The client validation is a convenience, the server validation is the
 * guarantee.
 */

/** The meal slots of a day. */
export const mealTypeSchema = z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]);

/** The unit a portion is expressed in. */
export const portionUnitSchema = z.enum([
  "GRAM",
  "PIECE",
  "BOWL",
  "PLATE",
  "CUP",
]);

/** Where the nutrition values of a food come from. */
export const nutritionSourceSchema = z.enum([
  "VERIFIED_DATABASE",
  "AIVO_CURATED",
  "USER_ENTERED",
  "AI_ESTIMATED",
]);

/** The largest portion a single food may have, in grams. */
export const MAX_PORTION_GRAMS = 3000;

/** The largest number of foods a single meal may contain. */
export const MAX_MEAL_FOODS = 30;

/** The largest number of days a meal plan may cover. */
export const MAX_PLAN_DAYS = 7;

/**
 * The time zone of the user.
 *
 * The schema is the shared IANA one of the package: every endpoint validates
 * the timezone the same way.
 */
export const timeZoneSchema = ianaTimeZoneSchema;

/** The largest preparation time a plan may require, in minutes. */
export const MAX_PREPARATION_MINUTES = 240;

/** The largest budget a plan may declare, in VND. */
export const MAX_BUDGET_VND = 100_000_000;

/**
 * A portion of a food.
 *
 * The value must be strictly positive: a zero gram portion carries no
 * nutrition and would only ever be a mistake.
 */
export const portionAmountSchema = z.object({
  value: z.number().positive().max(MAX_PORTION_GRAMS),
  unit: portionUnitSchema,
});

/** The largest calories a single food or meal may declare. */
export const MAX_SUMMARY_CALORIES = 10_000;

/** The largest grams a single nutrient of a food or meal may declare. */
export const MAX_SUMMARY_GRAMS = 2_000;

/** The nutrition of a food or a meal. */
export const nutritionSummarySchema = z.object({
  calories: z.number().min(0).max(MAX_SUMMARY_CALORIES),
  protein: z.number().min(0).max(MAX_SUMMARY_GRAMS),
  carbohydrates: z.number().min(0).max(MAX_SUMMARY_GRAMS),
  fat: z.number().min(0).max(MAX_SUMMARY_GRAMS),
  fiber: z.number().min(0).max(MAX_SUMMARY_GRAMS),
});

/**
 * A food the user confirms or edits before a meal is logged.
 *
 * The grams are sent by the client so that the server does not have to guess
 * which unit the user meant. The server still clamps the value.
 */
export const mealFoodInputSchema = z.object({
  /** The curated food id, when the food comes from the curated library. */
  foodId: z.string().trim().min(1).max(64).optional(),
  name: z.string().trim().min(1).max(120),
  amount: portionAmountSchema,
  grams: z.number().positive().max(MAX_PORTION_GRAMS),
  source: nutritionSourceSchema.optional(),
});

/**
 * The body of `POST /nutrition/scans`.
 *
 * The slot of the meal is optional: the user photographs the dish before he
 * knows when he will eat it, so the confirmation is where the slot is
 * chosen. Without a slot the server uses the slot the day expects right now,
 * in the time zone of the user.
 */
export const nutritionScanRequestSchema = z.object({
  mealType: mealTypeSchema.optional(),
  tz: timeZoneSchema.optional(),
});

/** The body of `POST /nutrition/meals`. */
export const createMealRequestSchema = z.object({
  /** The scan the meal is confirmed from. */
  scanId: z.string().trim().min(1).max(64).optional(),
  type: mealTypeSchema,
  /** ISO timestamp of the moment the food was eaten. */
  consumedAt: z.string().datetime({ offset: true }).optional(),
  foods: z.array(mealFoodInputSchema).min(1).max(MAX_MEAL_FOODS),
});

/** The body of `PUT /nutrition/meals/:id`. */
export const updateMealRequestSchema = z.object({
  type: mealTypeSchema.optional(),
  consumedAt: z.string().datetime({ offset: true }).optional(),
  foods: z.array(mealFoodInputSchema).min(1).max(MAX_MEAL_FOODS).optional(),
});

/** The body of `POST /nutrition/recommendations`. */
export const recommendationRequestSchema = z.object({
  mealType: mealTypeSchema,
  budgetAmount: z.number().int().positive().max(MAX_BUDGET_VND).optional(),
  currency: z.literal("VND").optional(),
  maxTimeMinutes: z
    .number()
    .int()
    .positive()
    .max(MAX_PREPARATION_MINUTES)
    .optional(),
  cookingPreference: z.enum(["COOK", "BUY", "EITHER"]).optional(),
  excludeMealIds: z.array(z.string().trim().min(1).max(64)).max(50).optional(),
});

/** The body of `POST /nutrition/meal-plans`. */
export const mealPlanRequestSchema = z.object({
  period: z.enum(["DAY", "WEEK"]),
  budgetAmount: z.number().int().positive().max(MAX_BUDGET_VND).optional(),
  currency: z.literal("VND").optional(),
  maxPreparationMinutes: z
    .number()
    .int()
    .positive()
    .max(MAX_PREPARATION_MINUTES)
    .optional(),
  weekdayMaxPreparationMinutes: z
    .number()
    .int()
    .positive()
    .max(MAX_PREPARATION_MINUTES)
    .optional(),
  weekendMaxPreparationMinutes: z
    .number()
    .int()
    .positive()
    .max(MAX_PREPARATION_MINUTES)
    .optional(),
  meals: z.array(mealTypeSchema).min(1).max(4),
});

/** The body of `POST /nutrition/meal-plans/:id/meals/:mealId/replace`. */
export const mealPlanReplaceRequestSchema = z.object({
  reason: z.enum([
    "TOO_EXPENSIVE",
    "TOO_MUCH_COOKING",
    "NOT_LIKED",
    "INGREDIENTS_UNAVAILABLE",
    "ATE_RECENTLY",
    "SOMETHING_ELSE",
  ]),
});

/**
 * The body of `POST /nutrition/meal-plans/:id/meals/:mealId/complete`.
 *
 * The body is optional: a planned meal is usually eaten exactly as it was
 * planned.
 */
export const completePlannedMealRequestSchema = z.object({
  actualMealId: z.string().min(1).optional(),
});

/** The query of `GET /nutrition/today`. */
export const dailyNutritionQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.")
    .optional(),
});

/**
 * The query of `GET /nutrition/diary`.
 *
 * The timezone matters: the day of the diary is a day of the user and not a
 * day of the server, so the slot of the day is the hour of the user.
 */
export const nutritionDiaryQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.")
    .optional(),
  tz: timeZoneSchema.optional(),
});

/** The query of `GET /nutrition/history`. */
export const mealHistoryQuerySchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.")
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.")
    .optional(),
});

/** The query of `GET /nutrition/foods`. */
export const foodSearchQuerySchema = z.object({
  query: z.string().max(120).optional(),
});

export type NutritionScanRequestInput = z.infer<
  typeof nutritionScanRequestSchema
>;
export type MealFoodInput = z.infer<typeof mealFoodInputSchema>;
export type CreateMealRequestInput = z.infer<typeof createMealRequestSchema>;
export type UpdateMealRequestInput = z.infer<typeof updateMealRequestSchema>;
export type RecommendationRequestInput = z.infer<
  typeof recommendationRequestSchema
>;
export type MealPlanRequestInput = z.infer<typeof mealPlanRequestSchema>;
export type MealPlanReplaceRequestInput = z.infer<
  typeof mealPlanReplaceRequestSchema
>;
