import type {
  AnalysisMealPhoto,
  AuthUser,
  DailyNutrition,
  FoodOption,
  FoodScan,
  FoodScanPolicy,
  InitialPlan,
  Meal,
  MealPlan,
  MealPlanDaySummary,
  MealImage,
  MealRecommendation,
  NutritionDiary,
  NutritionTarget,
  OnboardingProfile,
  OnboardingStateResponse,
  PlanSummary,
  PriceInfo,
  RecentFood,
  RecommendationResponse,
} from "@aivo/types";
import { z } from "zod";

import { onboardingProfileSchema } from "./onboarding";
import {
  nutritionSummarySchema,
  portionAmountSchema,
  portionUnitSchema,
} from "./nutrition";

/**
 * The shared response validation.
 *
 * The API documents its responses with these schemas, and the clients can use
 * the same schemas to read an answer. A schema is declared against its shared
 * type, so a shape that drifts from the type is a compile error rather than a
 * wrong document.
 */

/** The public shape of an error response. */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

/** The authenticated AIVO user. */
export const authUserSchema: z.ZodType<AuthUser> = z.object({
  id: z.string(),
  email: z.string().nullable(),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** The body of `POST /auth/email/otp/request`. */
export const otpRequestResponseSchema = z.object({
  success: z.literal(true),
});

/** A server side session, without the token. */
export const sessionSummarySchema = z.object({
  id: z.string(),
  expiresAt: z.string(),
});

/** The body of `POST /auth/email/otp/verify`. */
export const otpVerifyResponseSchema = z.object({
  user: authUserSchema,
  isNewUser: z.boolean(),
  session: sessionSummarySchema,
  /**
   * The session token, only for the mobile client.
   *
   * The web client receives the session as an HttpOnly cookie instead.
   */
  token: z.string().optional(),
});

/** The body of `POST /auth/session/exchange`. */
export const sessionExchangeResponseSchema = z.object({
  token: z.string(),
  expiresAt: z.string(),
});

/** The body of `GET /auth/session`. */
export const sessionResponseSchema = z.object({
  user: authUserSchema,
  session: sessionSummarySchema,
});

/**
 * One identity of the user, as the clients show it.
 *
 * The identifier of the provider never leaves the server: the clients only
 * need to know which sign-in methods are linked to the account.
 */
export const authIdentitySummarySchema = z.object({
  provider: z.enum(["google", "facebook", "email"]),
  email: z.string().nullable(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
});

/** The body of `GET /auth/identities`. */
export const authIdentitiesResponseSchema = z.object({
  identities: z.array(authIdentitySummarySchema),
});

/** A food inside a meal. */
export const mealFoodSchema = z.object({
  id: z.string(),
  name: z.string(),
  nameEn: z.string().nullable(),
  amount: portionAmountSchema,
  grams: z.number(),
  nutrition: nutritionSummarySchema,
  source: z.enum([
    "VERIFIED_DATABASE",
    "AIVO_CURATED",
    "USER_ENTERED",
    "AI_ESTIMATED",
  ]),
  confidence: z.enum(["HIGH", "NEEDS_REVIEW", "UNABLE_TO_ESTIMATE"]).nullable(),
});

/**
 * A meal of a report that has a photo.
 *
 * The bytes of the photo are never part of a report: the client asks the
 * nutrition route for the photo of the meal.
 */
export const analysisMealPhotoSchema: z.ZodType<AnalysisMealPhoto> = z.object({
  mealId: z.string(),
  date: z.string(),
  type: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  name: z.string(),
  calories: z.number(),
  aiCalories: z.number().nullable(),
});

/** A logged meal. */
export const mealSchema: z.ZodType<Meal> = z.object({  id: z.string(),
  userId: z.string(),
  type: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  consumedAt: z.string(),
  foods: z.array(mealFoodSchema),
  nutrition: nutritionSummarySchema,
  source: z.enum(["SCAN", "MANUAL", "MEAL_PLAN"]),
  scanId: z.string().nullable(),
  hasPhoto: z.boolean(),
  aiNutrition: nutritionSummarySchema.nullable(),
  createdAt: z.string(),
});

/**
 * The nutrition target of a day.
 */
const nutritionTargetSchema = z
  .object({
    calories: z.number(),
    proteinGrams: z.number(),
    carbohydrateGrams: z.number(),
    fatGrams: z.number(),
    fiberGrams: z.number(),
    effectiveDate: z.string(),
  })
  .nullable() as z.ZodType<NutritionTarget | null>;

/** The nutrition of a day. */
export const dailyNutritionSchema: z.ZodType<DailyNutrition> = z.object({
  date: z.string(),
  consumed: nutritionSummarySchema,
  target: nutritionTargetSchema,
  remaining: nutritionSummarySchema.nullable(),
});

/**
 * The state of the meal plan of a day.
 */
export const mealPlanDaySummarySchema: z.ZodType<MealPlanDaySummary> = z.object({
  total: z.number(),
  eaten: z.number(),
  isEmpty: z.boolean(),
  isComplete: z.boolean(),
});

/**
 * One food the user ate recently.
 */
export const recentFoodSchema: z.ZodType<RecentFood> = z.object({
  foodId: z.string().nullable(),
  name: z.string(),
  nameEn: z.string().nullable(),
  grams: z.number(),
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  consumedAt: z.string(),
});

/**
 * The state of the nutrition of the day.
 *
 * The endpoint answers with everything the nutrition home needs in one read,
 * so the client never computes a number of its own.
 */
export const nutritionDiarySchema: z.ZodType<NutritionDiary> = z.object({
  date: z.string(),
  consumed: nutritionSummarySchema,
  target: nutritionTargetSchema,
  remaining: nutritionSummarySchema.nullable(),
  meals: z.array(mealSchema),
  expectedSlot: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]).nullable(),
  remainingSlots: z.array(z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"])),
  plan: mealPlanDaySummarySchema.nullable(),
  recentFoods: z.array(recentFoodSchema),
});

/** A food the AI identified in the photo. */
export const foodScanCandidateSchema = z.object({
  id: z.string(),
  foodId: z.string().nullable(),
  name: z.string(),
  localName: z.string().nullable(),
  amount: portionAmountSchema,
  grams: z.number(),
  confidence: z.enum(["HIGH", "NEEDS_REVIEW", "UNABLE_TO_ESTIMATE"]),
  rawConfidence: z.number(),
  nutrition: nutritionSummarySchema,
  source: z.enum([
    "VERIFIED_DATABASE",
    "AIVO_CURATED",
    "USER_ENTERED",
    "AI_ESTIMATED",
  ]),
});

/** The result of a food scan. */
export const foodScanSchema: z.ZodType<FoodScan> = z.object({
  id: z.string(),
  userId: z.string(),
  status: z.enum(["NEEDS_CONFIRMATION", "CONFIRMED", "FAILED"]),
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  candidates: z.array(foodScanCandidateSchema),
  estimatedNutrition: nutritionSummarySchema,
  confidence: z.enum(["HIGH", "NEEDS_REVIEW", "UNABLE_TO_ESTIMATE"]),
  model: z.string(),
  photoKept: z.boolean(),
  photoRetentionDays: z.number().nullable(),
  createdAt: z.string(),
});

/** The response of `GET /nutrition/scans/policy`. */
export const foodScanPolicySchema: z.ZodType<FoodScanPolicy> = z.object({
  plan: z.enum(["FREE", "PLUS", "PRO"]),
  photoKept: z.boolean(),
  photoRetentionDays: z.number().nullable(),
  scanEnabled: z.boolean(),
});

/** The response of `DELETE /nutrition/meals/:id`. */
export const deletedMealResponseSchema = z.object({
  deleted: z.literal(true),
});
/** A source of a price, with the moment it was observed. */
export const priceInfoSchema: z.ZodType<PriceInfo> = z.object({
  amount: z.number(),
  currency: z.literal("VND"),
  source: z.enum([
    "CURATED_ESTIMATE",
    "MERCHANT_CURRENT",
    "RECIPE_INGREDIENT",
    "USER_ENTERED",
    "AI_ESTIMATE",
  ]),
  observedAt: z.string(),
});

/** A food the user can pick from the curated library. */
export const foodOptionSchema: z.ZodType<FoodOption> = z.object({
  id: z.string(),
  name: z.string(),
  nameEn: z.string().nullable(),
  category: z.enum([
    "RICE",
    "NOODLE",
    "BREAD",
    "SOUP",
    "MEAT",
    "SEAFOOD",
    "EGG",
    "SOY",
    "VEGETABLE",
    "FRUIT",
    "DRINK",
    "SNACK",
    "SAUCE",
  ]),
  typicalServingGrams: z.number(),
  nutritionPer100g: nutritionSummarySchema,
  price: priceInfoSchema.nullable(),
});

/**
 * The image of a dish.
 *
 * The image is `null` while the library has no picture for the dish, so a
 * client draws a placeholder instead of a broken picture.
 */
export const mealImageSchema: z.ZodType<MealImage> = z.object({
  url: z.string(),
  mediaType: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
});

/** A ranked meal recommendation. */
export const mealRecommendationSchema: z.ZodType<MealRecommendation> = z.object(
  {
    id: z.string(),
    name: z.string(),
    nameEn: z.string().nullable(),
    nutrition: nutritionSummarySchema,
    price: priceInfoSchema.nullable(),
    prepMinutes: z.number(),
    reasons: z.array(
      z.enum([
        "HIGH_PROTEIN",
        "FITS_REMAINING_CALORIES",
        "WITHIN_BUDGET",
        "READY_QUICKLY",
        "MATCHES_PREFERENCE",
        "MATCHES_DIET",
      ]),
    ),
    score: z.number(),
    image: mealImageSchema.nullable(),
  },
);

/** The response of `POST /nutrition/recommendations`. */
export const recommendationResponseSchema: z.ZodType<RecommendationResponse> =
  z.object({
    remaining: nutritionSummarySchema,
    recommendations: z.array(mealRecommendationSchema),
    infeasible: z.boolean(),
    notice: z
      .enum(["NO_MATCH_WITH_BUDGET", "NO_MATCH_WITH_TIME", "NO_MATCH"])
      .nullable(),
  });

/** A planned meal inside a plan. */
export const mealPlanMealSchema = z.object({
  id: z.string(),
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  dayIndex: z.number(),
  name: z.string(),
  nameEn: z.string().nullable(),
  nutrition: nutritionSummarySchema,
  price: priceInfoSchema.nullable(),
  prepMinutes: z.number(),
  completed: z.boolean(),
  completedMealId: z.string().nullable(),
  image: mealImageSchema.nullable(),
});

/** A day inside a plan. */
export const mealPlanDaySchema = z.object({
  date: z.string(),
  dayIndex: z.number(),
  meals: z.array(mealPlanMealSchema),
  nutrition: nutritionSummarySchema,
  estimatedCost: z.number(),
  prepMinutes: z.number(),
});

/** A meal plan. */
export const mealPlanSchema: z.ZodType<MealPlan> = z.object({
  id: z.string(),
  userId: z.string(),
  period: z.enum(["DAY", "WEEK"]),
  budgetAmount: z.number().nullable(),
  currency: z.literal("VND"),
  days: z.array(mealPlanDaySchema),
  createdAt: z.string(),
});

/** The onboarding state of a user. */
export const onboardingStateResponseSchema: z.ZodType<OnboardingStateResponse> =
  z.object({
    status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]),
    currentStep: z.enum([
      "WELCOME",
      "PRIMARY_GOAL",
      "BASIC_PROFILE",
      "BODY_PROFILE",
      "ACTIVITY_LEVEL",
      "TRAINING_EXPERIENCE",
      "WORKOUT_LOCATION",
      "WORKOUT_FREQUENCY",
      "NUTRITION_INTRO",
      "NUTRITION_STYLE",
      "LIFESTYLE",
      "REVIEW",
    ]),
    profile: onboardingProfileSchema as z.ZodType<OnboardingProfile>,
    completedAt: z.string().nullable(),
    dismissed: z.boolean(),
  });

/** The nutrition part of the initial plan. */
const planNutritionSchema = z.object({
  dailyCalories: z.number(),
  proteinGrams: z.number(),
  fatGrams: z.number(),
  carbohydrateGrams: z.number(),
});

/** The summary of the initial plan. */
export const planSummarySchema: z.ZodType<PlanSummary> = z.object({
  goal: z.enum([
    "LOSE_FAT",
    "BUILD_MUSCLE",
    "IMPROVE_FITNESS",
    "MAINTAIN_HEALTH",
    "BUILD_HEALTHIER_HABITS",
  ]),
  workoutsPerWeek: z.number(),
  averageSessionMinutes: z.number(),
  dailySteps: z.number(),
  nutrition: planNutritionSchema.nullable(),
  createdAt: z.string(),
});

/** The response of `POST /onboarding/complete`. */
export const onboardingCompleteResponseSchema = z.object({
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]),
  plan: planSummarySchema,
});

/** The initial plan generated from the onboarding profile. */
export const initialPlanSchema: z.ZodType<InitialPlan> = z.object({
  goal: z.enum([
    "LOSE_FAT",
    "BUILD_MUSCLE",
    "IMPROVE_FITNESS",
    "MAINTAIN_HEALTH",
    "BUILD_HEALTHIER_HABITS",
  ]),
  nutrition: planNutritionSchema.nullable(),
  training: z.object({
    daysPerWeek: z.number(),
    sessionMinutes: z.number(),
    focus: z.array(
      z.enum(["STRENGTH", "CARDIO", "WALKING", "RUNNING", "MOBILITY", "MIXED"]),
    ),
    weeklySplit: z.array(z.string()),
  }),
  movement: z.object({
    dailySteps: z.number(),
  }),
  generatedAt: z.string(),
});

/** The response of `GET /nutrition/history`. */
export const mealHistoryResponseSchema = z.object({
  meals: z.array(mealSchema),
});

/** The response of `GET /nutrition/meal-plans`. */
export const mealPlanListResponseSchema = z.object({
  plans: z.array(mealPlanSchema),
});

/** The response of `GET /nutrition/foods`. */
export const foodSearchResponseSchema = z.object({
  foods: z.array(foodOptionSchema),
});
