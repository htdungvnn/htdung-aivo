import type {
  DailyNutrition,
  FoodOption,
  FoodScan,
  Meal,
  MealPlan,
  MealPlanReplaceRequest,
  MealType,
  NutritionDiary,
  NutritionErrorCode,
  RecommendationRequest,
  RecommendationResponse,
} from "@aivo/types";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The nutrition client for the AIVO API.
 *
 * The web app is a UI only: it never calculates a nutrition value and never
 * decides whether a meal fits a target. It asks the server, and it renders
 * what the server answers.
 */

/** Map a failed response onto a typed nutrition error. */
async function toNutritionError(response: Response): Promise<ApiError> {
  return toApiError(response, "NUTRITION_INTERNAL_ERROR" as NutritionErrorCode);
}

/**
 * The nutrition of a day.
 */
export async function getToday(date?: string): Promise<DailyNutrition> {
  const query = date ? `?date=${encodeURIComponent(date)}` : "";
  const response = await fetch(`${API_BASE_URL}/nutrition/today${query}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as DailyNutrition;
}

/**
 * The diary of the day.
 *
 * The endpoint answers with everything the nutrition home shows in one read:
 * the nutrition of the day, the meals of the day, the slot the day expects
 * right now, the state of the meal plan and the foods the user ate
 * recently.
 */
export async function getDiary(date?: string): Promise<NutritionDiary> {
  const query = new URLSearchParams({
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  });

  if (date) {
    query.set("date", date);
  }

  const response = await fetch(
    `${API_BASE_URL}/nutrition/diary?${query.toString()}`,
    {
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as NutritionDiary;
}

/**
 * The meals of a date range.
 */
export async function getHistory(
  from: string,
  to: string,
): Promise<{ meals: Meal[] }> {
  const query = new URLSearchParams({ from, to });
  const response = await fetch(
    `${API_BASE_URL}/nutrition/history?${query.toString()}`,
    {
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as { meals: Meal[] };
}

/**
 * Analyse a photo of a meal.
 *
 * The photo is sent as a multipart body. On a paid plan the server keeps it
 * for 30 days to recalculate the nutrition and to build the reports; on the
 * Free plan it is analysed and dropped.
 *
 * The slot of the meal is not sent: the user photographs the dish before he
 * knows when he will eat it, so the slot is chosen at the confirmation. The
 * server reads the slot of the day from the time zone of the user.
 */
export async function scanFood(
  image: Blob,
  timeZone?: string,
): Promise<FoodScan> {
  const form = new FormData();
  form.append(
    "tz",
    timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
  );
  form.append("image", image, "meal.jpg");

  const response = await fetch(`${API_BASE_URL}/nutrition/scans`, {
    method: "POST",
    body: form,
    credentials: "include",
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as FoodScan;
}

/**
 * Read a scan.
 */
export async function getScan(scanId: string): Promise<FoodScan> {
  const response = await fetch(`${API_BASE_URL}/nutrition/scans/${scanId}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as FoodScan;
}

/**
 * The foods of a meal, as the diary accepts them.
 */
export type MealFoodInput = {
  foodId?: string;
  name: string;
  amount: { value: number; unit: "GRAM" | "PIECE" | "BOWL" | "PLATE" | "CUP" };
  grams: number;
};

/**
 * Log a meal, either from a confirmed scan or by hand.
 */
export async function createMeal(input: {
  type: MealType;
  foods: MealFoodInput[];
  scanId?: string;
  consumedAt?: string;
}): Promise<Meal> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meals`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as Meal;
}

/**
 * Update the foods of a meal.
 */
export async function updateMeal(
  mealId: string,
  input: { type: MealType; foods: MealFoodInput[] },
): Promise<Meal> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meals/${mealId}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as Meal;
}

/**
 * Delete a meal.
 */
export async function deleteMeal(mealId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meals/${mealId}`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!response.ok && response.status !== 204) {
    throw await toNutritionError(response);
  }
}

/**
 * The URL of the photo of a meal.
 *
 * The photo is never a public URL: the API checks the session and the
 * ownership of the meal, and the photo is deleted after a month. A meal
 * without a photo, or a photo that is already gone, answers with a 404 and
 * the caller shows the placeholder.
 */
export function mealPhotoUrl(mealId: string): string {
  return `${API_BASE_URL}/nutrition/meals/${encodeURIComponent(mealId)}/photo`;
}

/**
 * The recommendations for the next meal.
 */
export async function getRecommendations(
  request: RecommendationRequest,
): Promise<RecommendationResponse> {
  const response = await fetch(`${API_BASE_URL}/nutrition/recommendations`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as RecommendationResponse;
}

/**
 * Search the curated food library.
 */
export async function searchFoods(query: string): Promise<FoodOption[]> {
  const search = new URLSearchParams({ query });
  const response = await fetch(
    `${API_BASE_URL}/nutrition/foods?${search.toString()}`,
    {
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  const body = (await response.json()) as { foods: FoodOption[] };
  return body.foods;
}

/**
 * Create a meal plan.
 */
export async function createMealPlan(input: {
  period: "DAY" | "WEEK";
  meals: MealType[];
  budgetAmount?: number;
  weekdayMaxPreparationMinutes?: number;
  weekendMaxPreparationMinutes?: number;
}): Promise<MealPlan> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meal-plans`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as MealPlan;
}

/**
 * Read a meal plan.
 */
export async function getMealPlan(planId: string): Promise<MealPlan> {
  const response = await fetch(
    `${API_BASE_URL}/nutrition/meal-plans/${planId}`,
    {
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as MealPlan;
}

/**
 * The meal plans of the user.
 */
export async function listMealPlans(): Promise<MealPlan[]> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meal-plans`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  const body = (await response.json()) as { plans: MealPlan[] };
  return body.plans;
}

/**
 * Replace a planned meal.
 */
export async function replacePlannedMeal(
  planId: string,
  mealId: string,
  reason: MealPlanReplaceRequest["reason"],
): Promise<MealPlan> {
  const response = await fetch(
    `${API_BASE_URL}/nutrition/meal-plans/${planId}/meals/${mealId}/replace`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ reason }),
    },
  );

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as MealPlan;
}

/**
 * Mark a planned meal as eaten.
 */
export async function completePlannedMeal(
  planId: string,
  mealId: string,
  actualMealId?: string | null,
): Promise<MealPlan> {
  const response = await fetch(
    `${API_BASE_URL}/nutrition/meal-plans/${planId}/meals/${mealId}/complete`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ actualMealId: actualMealId ?? null }),
    },
  );

  if (!response.ok) {
    throw await toNutritionError(response);
  }

  return (await response.json()) as MealPlan;
}

export { ApiError };
