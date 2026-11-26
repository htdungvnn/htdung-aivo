/**
 * Shared nutrition contracts for AIVO.
 *
 * These types are the stable cross-application surface for the nutrition
 * feature. The API owns the authoritative state; the clients only render and
 * submit it.
 */

import type { SubscriptionPlan } from "./subscription";

/** The meal slots of a day. */
export type MealType = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";

/** How a meal entered the diary. */
export type MealSource = "SCAN" | "MANUAL" | "MEAL_PLAN";

/**
 * Where the nutrition values of a food come from.
 *
 * The provenance is stored with every food so that the user always knows
 * whether a value is measured or estimated.
 */
export type NutritionSource =
  "VERIFIED_DATABASE" | "AIVO_CURATED" | "USER_ENTERED" | "AI_ESTIMATED";

/** The broad category of a food. */
export type FoodCategory =
  | "RICE"
  | "NOODLE"
  | "BREAD"
  | "SOUP"
  | "MEAT"
  | "SEAFOOD"
  | "EGG"
  | "SOY"
  | "VEGETABLE"
  | "FRUIT"
  | "DRINK"
  | "SNACK"
  | "SAUCE";

/** The unit a portion is expressed in. */
export type PortionUnit = "GRAM" | "PIECE" | "BOWL" | "PLATE" | "CUP";

/** How a food may be eaten. */
export type DietTag =
  "VEGETARIAN" | "VEGAN" | "HALAL" | "HIGH_PROTEIN" | "LOW_FAT";

/** The confidence of an AI identification, as a product level classification. */
export type ConfidenceLevel = "HIGH" | "NEEDS_REVIEW" | "UNABLE_TO_ESTIMATE";

/** The lifecycle of a food scan. */
export type ScanStatus = "NEEDS_CONFIRMATION" | "CONFIRMED" | "FAILED";

/** Where a price comes from. */
export type PriceSource =
  | "CURATED_ESTIMATE"
  | "MERCHANT_CURRENT"
  | "RECIPE_INGREDIENT"
  | "USER_ENTERED"
  | "AI_ESTIMATE";

/** The currency AIVO prices are expressed in. */
export type Currency = "VND";

/**
 * An observed price of a food.
 *
 * The observation is what was *seen*, not what the package believes: a price
 * review is a row and never a release. The row carries the day it was
 * observed, so the user can tell how old a price is.
 */
export type PriceObservation = {
  /** The identifier of the food or of the meal. */
  foodId: string;
  /** The observed price, in VND. */
  priceVnd: number;
  /** The day the price was observed, as `YYYY-MM-DD`. */
  observedAt: string;
  /** Where the observation comes from. */
  source: PriceSource;
};

/** The nutrition targets of a day. */
export type NutritionTarget = {
  calories: number;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
  fiberGrams: number;
  effectiveDate: string;
};

/** The nutrition of a food or a meal. */
export type NutritionSummary = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
};

/** A portion of a food. */
export type PortionAmount = {
  value: number;
  unit: PortionUnit;
};

/** The source of a price, with the moment it was observed. */
export type PriceInfo = {
  amount: number;
  currency: Currency;
  source: PriceSource;
  observedAt: string;
};

/** A food inside a meal. */
export type MealFood = {
  id: string;
  name: string;
  nameEn: string | null;
  amount: PortionAmount;
  grams: number;
  nutrition: NutritionSummary;
  source: NutritionSource;
  confidence: ConfidenceLevel | null;
};

/** A logged meal. */
export type Meal = {
  id: string;
  userId: string;
  type: MealType;
  consumedAt: string;
  foods: MealFood[];
  nutrition: NutritionSummary;
  source: MealSource;
  scanId: string | null;
  /**
   * True when the meal has a photo.
   *
   * The photo itself is never sent as a payload: the client asks the API
   * for it. The flag tells the client whether to show the photo or the
   * placeholder.
   */
  hasPhoto: boolean;
  /**
   * The nutrition the AI recalculated from the photo of the meal.
   *
   * It is null when the recalculation did not run, when it was refused, or
   * when its answer was dropped as implausible. It never replaces
   * `nutrition`, which stays the nutrition of the meal.
   */
  aiNutrition: NutritionSummary | null;
  createdAt: string;
};

/** The nutrition of a day. */
export type DailyNutrition = {
  date: string;
  consumed: NutritionSummary;
  target: NutritionTarget | null;
  remaining: NutritionSummary | null;
};

/**
 * The state of the meal plan of a day.
 *
 * The user learns that he has a plan from a screen he has to open. The
 * nutrition home answers that in one line, so the summary lives with the
 * nutrition of the day.
 */
export type MealPlanDaySummary = {
  /** The dishes the day proposes. */
  total: number;
  /** The dishes the user already ate. */
  eaten: number;
  /** True when the day carries no plan. */
  isEmpty: boolean;
  /** True when every dish of the day is eaten. */
  isComplete: boolean;
};

/**
 * One food the user ate recently.
 *
 * The manual entry of a meal starts with an empty search field. The dish the
 * user ate yesterday is the dish he will type today, so the screen offers it
 * in one tap.
 */
export type RecentFood = {
  /**
   * The id of the curated food, when the food comes from the curated
   * library.
   *
   * The id is sent back with the one-tap log, so the diary takes the
   * nutrition of the food from the library instead of from the client.
   */
  foodId: string | null;
  /** The name of the food, as the user saw it. */
  name: string;
  /** The English name of the food, when the food carries one. */
  nameEn: string | null;
  /** The portion the user ate, in grams. */
  grams: number;
  /** The slot the user ate it in. */
  mealType: MealType;
  /** The moment the user ate it. */
  consumedAt: string;
};

/**
 * The state of the nutrition of the day.
 *
 * The endpoint answers with everything the nutrition home needs in one read:
 * the nutrition of the day, the meals of the day, the slot the day expects
 * right now, the state of the meal plan and the foods the user ate
 * recently.
 *
 * The clients render it and never add a number of their own.
 */
export type NutritionDiary = {
  /** The day, as `YYYY-MM-DD`. */
  date: string;
  /** What the user ate. */
  consumed: NutritionSummary;
  /** The target of the day. */
  target: NutritionTarget | null;
  /** What is left of the target of the day. */
  remaining: NutritionSummary | null;
  /** The meals of the day. */
  meals: Meal[];
  /**
   * The slot the day expects right now.
   *
   * It is `null` when the hour of the day falls outside every slot: the
   * screen then offers the manual entry and the snack.
   */
  expectedSlot: MealType | null;
  /** The slots of the day that are still to come. */
  remainingSlots: MealType[];
  /** The state of the meal plan of the day, or `null` when there is no plan. */
  plan: MealPlanDaySummary | null;
  /** The foods the user ate recently. */
  recentFoods: RecentFood[];
};

/** A food the AI identified in the photo. */
export type FoodScanCandidate = {
  id: string;
  /**
   * The id of the curated food the candidate resolved to.
   *
   * The client sends this back when the user confirms the scan, so the meal
   * takes its nutrition from the library instead of from the client.
   */
  foodId: string | null;
  name: string;
  localName: string | null;
  amount: PortionAmount;
  grams: number;
  confidence: ConfidenceLevel;
  rawConfidence: number;
  nutrition: NutritionSummary;
  source: NutritionSource;
};

/** The result of a food scan. */
export type FoodScan = {
  id: string;
  userId: string;
  status: ScanStatus;
  mealType: MealType;
  candidates: FoodScanCandidate[];
  estimatedNutrition: NutritionSummary;
  /** The confidence of the analysis as a whole. */
  confidence: ConfidenceLevel;
  model: string;
  /**
   * True when the photo of the scan is kept.
   *
   * The Free plan analyses the photo and drops it right away, so the client
   * can tell the user the truth instead of promising a photo it will never
   * show again.
   */
  photoKept: boolean;
  /**
   * The number of days the photo of the scan is kept.
   *
   * It is `0` when the photo is dropped right away, and `null` when the
   * server does not know: the client then says nothing about a duration.
   */
  photoRetentionDays: number | null;
  createdAt: string;
};

/**
 * What the plan of the user does with the photo of a scan.
 *
 * The screen of the scan shows the retention before the photo is taken, so it
 * needs to read it from the server instead of guessing it from the plan.
 */
export type FoodScanPolicy = {
  /** The plan of the user right now. */
  plan: SubscriptionPlan;
  /**
   * True when the photo of a scan is kept.
   *
   * The Free plan analyses the photo and drops it right away, so the client
   * can tell the truth instead of promising a photo it will never show again.
   */
  photoKept: boolean;
  /**
   * The number of days the photo of a scan is kept.
   *
   * It is `0` when the photo is dropped right away, and `null` when the
   * server does not know: the client then says nothing about a duration.
   */
  photoRetentionDays: number | null;
  /** True when the plan of the user may still run a scan. */
  scanEnabled: boolean;
};

/** A food the user can pick from the curated library. */
export type FoodOption = {
  id: string;
  name: string;
  nameEn: string | null;
  category: FoodCategory;
  typicalServingGrams: number;
  nutritionPer100g: NutritionSummary;
  price: PriceInfo | null;
};

/** A curated meal that can be recommended or planned. */
export type CuratedMealOption = {
  id: string;
  name: string;
  nameEn: string | null;
  mealTypes: MealType[];
  nutrition: NutritionSummary;
  price: PriceInfo | null;
  prepMinutes: number;
  tags: DietTag[];
};

/**
 * The image of a dish.
 *
 * The image is a public address of the object in the bucket of the media of
 * AIVO. It is `null` when the dish has no image yet, so a client draws a
 * placeholder instead of a broken picture.
 *
 * The address is a key of the catalog, never an address of a private
 * resource: it carries no secret and no identifier of the user.
 */
export type MealImage = {
  /** The public address of the image. */
  url: string;
  /** The media type of the image, such as `image/webp`. */
  mediaType: string;
  /** The width of the image in pixels, when it is known. */
  width: number | null;
  /** The height of the image in pixels, when it is known. */
  height: number | null;
};

/** Why a recommendation fits. */
export type RecommendationReason =
  | "HIGH_PROTEIN"
  | "FITS_REMAINING_CALORIES"
  | "WITHIN_BUDGET"
  | "READY_QUICKLY"
  | "MATCHES_PREFERENCE"
  | "MATCHES_DIET";

/** A ranked meal recommendation. */
export type MealRecommendation = {
  id: string;
  name: string;
  nameEn: string | null;
  nutrition: NutritionSummary;
  price: PriceInfo | null;
  prepMinutes: number;
  reasons: RecommendationReason[];
  score: number;
  /**
   * The image of the dish, when it has one.
   *
   * The field is `null` while the library has no image for the dish, so a
   * client draws a placeholder instead of a broken picture.
   */
  image: MealImage | null;
};

/** The request body of `POST /nutrition/recommendations`. */
export type RecommendationRequest = {
  mealType: MealType;
  budgetAmount?: number;
  currency?: Currency;
  maxTimeMinutes?: number;
  cookingPreference?: "COOK" | "BUY" | "EITHER";
  excludeMealIds?: string[];
};

/**
 * The reason why no recommendation could be made.
 *
 * The API answers with a stable code rather than a sentence, so the client can
 * render the explanation in the language of the user.
 */
export type RecommendationNoticeCode =
  /** The budget is the constraint that could not be satisfied. */
  | "NO_MATCH_WITH_BUDGET"
  /** The preparation time is the constraint that could not be satisfied. */
  | "NO_MATCH_WITH_TIME"
  /** None of the candidate meals satisfied the filters. */
  | "NO_MATCH";

/** The response of `POST /nutrition/recommendations`. */
export type RecommendationResponse = {
  remaining: NutritionSummary;
  recommendations: MealRecommendation[];
  /** Set when no candidate satisfied every hard constraint. */
  infeasible: boolean;
  /**
   * The reason the recommendation list is empty, as a stable code.
   *
   * The client localizes it; the API never returns a user facing sentence.
   */
  notice: RecommendationNoticeCode | null;
};

/** The request body of `POST /nutrition/meal-plans`. */
export type MealPlanRequest = {
  period: "DAY" | "WEEK";
  budgetAmount?: number;
  currency?: Currency;
  maxPreparationMinutes?: number;
  weekdayMaxPreparationMinutes?: number;
  weekendMaxPreparationMinutes?: number;
  meals: MealType[];
};

/** A planned meal inside a plan. */
export type MealPlanMeal = {
  id: string;
  mealType: MealType;
  dayIndex: number;
  name: string;
  nameEn: string | null;
  nutrition: NutritionSummary;
  price: PriceInfo | null;
  prepMinutes: number;
  completed: boolean;
  completedMealId: string | null;
  /**
   * The picture of the dish, when it has one.
   *
   * The field is `null` while the library has no picture for the dish, so a
   * client draws a placeholder instead of a broken picture. It is the same
   * shape as the picture of a recommendation: the address of the object in
   * the bucket of the media, never the bytes themselves.
   */
  image: MealImage | null;
};

/** A day inside a plan. */
export type MealPlanDay = {
  date: string;
  dayIndex: number;
  meals: MealPlanMeal[];
  nutrition: NutritionSummary;
  estimatedCost: number;
  prepMinutes: number;
};

/** A meal plan. */
export type MealPlan = {
  id: string;
  userId: string;
  period: "DAY" | "WEEK";
  budgetAmount: number | null;
  currency: Currency;
  days: MealPlanDay[];
  createdAt: string;
};

/** The request body of `POST /nutrition/meal-plans/:id/meals/:mealId/replace`. */
export type MealPlanReplaceRequest = {
  reason:
    | "TOO_EXPENSIVE"
    | "TOO_MUCH_COOKING"
    | "NOT_LIKED"
    | "INGREDIENTS_UNAVAILABLE"
    | "ATE_RECENTLY"
    | "SOMETHING_ELSE";
};

/**
 * Stable, public nutrition error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `NUTRITION_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type NutritionErrorCode =
  | "INVALID_REQUEST"
  | "NUTRITION_SCAN_FAILED"
  | "NUTRITION_IMAGE_TOO_LARGE"
  | "NUTRITION_IMAGE_UNSUPPORTED"
  | "NUTRITION_SCAN_NOT_FOUND"
  | "NUTRITION_MEAL_NOT_FOUND"
  | "NUTRITION_PHOTO_NOT_FOUND"
  | "NUTRITION_PLAN_NOT_FOUND"
  | "NUTRITION_PLAN_INFEASIBLE"
  | "NUTRITION_NO_TARGET"
  | "NUTRITION_INTERNAL_ERROR";
