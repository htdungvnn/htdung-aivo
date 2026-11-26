import type {
  DailyNutrition,
  FoodOption,
  FoodScan,
  FoodScanPolicy,
  Meal,
  MealPlan,
  MealPlanReplaceRequest,
  MealType,
  NutritionDiary,
  RecommendationRequest,
  RecommendationResponse,
} from "@aivo/types";

import { API_BASE_URL } from "../auth/constants";

/**
 * The nutrition client for the AIVO API.
 *
 * The mobile app is a UI only: it never calculates a nutrition value and never
 * decides whether a meal fits a target. It asks the server and renders what
 * the server answers.
 */

/** The error thrown when the API returns a non-2xx response. */
export class NutritionApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "NutritionApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toNutritionApiError(
  response: Response,
): Promise<NutritionApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;
    if (typeof code === "string" && typeof message === "string") {
      return new NutritionApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }
  return new NutritionApiError(
    "NUTRITION_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The nutrition of a day.
 */
export async function getToday(
  token: string,
  date?: string,
): Promise<DailyNutrition> {
  const query = date ? `?date=${encodeURIComponent(date)}` : "";
  const response = await fetch(`${API_BASE_URL}/nutrition/today${query}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toNutritionApiError(response);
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
export async function getDiary(
  token: string,
  date?: string,
): Promise<NutritionDiary> {
  const query = new URLSearchParams({
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  });

  if (date) {
    query.set("date", date);
  }

  const response = await fetch(
    `${API_BASE_URL}/nutrition/diary?${query.toString()}`,
    {
      headers: { authorization: `Bearer ${token}` },
    },
  );

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as NutritionDiary;
}

/**
 * The meals of a date range.
 */
export async function getHistory(
  token: string,
  from: string,
  to: string,
): Promise<{ meals: Meal[] }> {
  const query = new URLSearchParams({ from, to });
  const response = await fetch(
    `${API_BASE_URL}/nutrition/history?${query.toString()}`,
    {
      headers: { authorization: `Bearer ${token}` },
    },
  );

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as { meals: Meal[] };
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
  token: string,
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
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as FoodScan;
}

/**
 * Read the policy of the scan of the food.
 *
 * The screen shows what the plan of the user does with the photo before the
 * photo is taken, so it reads it from the server instead of guessing it.
 */
export async function getScanPolicy(
  token: string,
): Promise<FoodScanPolicy> {
  const response = await fetch(`${API_BASE_URL}/nutrition/scans/policy`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as FoodScanPolicy;
}

/**
 * Read a scan of the user.
 */
export async function getScan(
  token: string,
  scanId: string,
): Promise<FoodScan> {
  const response = await fetch(
    `${API_BASE_URL}/nutrition/scans/${encodeURIComponent(scanId)}`,
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as FoodScan;
}

/**
 * Log a meal, either from a confirmed scan or by hand.
 */
export async function createMeal(
  token: string,
  input: {
    type: MealType;
    foods: MealFoodInput[];
    scanId?: string;
    consumedAt?: string;
  },
): Promise<Meal> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meals`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as Meal;
}

/**
 * Update a meal.
 *
 * The foods of the meal are sent again, so the diary of the day always
 * matches the meal the user sees.
 */
export async function updateMeal(
  token: string,
  mealId: string,
  input: { type: MealType; foods: MealFoodInput[] },
): Promise<Meal> {
  const response = await fetch(
    `${API_BASE_URL}/nutrition/meals/${encodeURIComponent(mealId)}`,
    {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as Meal;
}

/**
 * Delete a meal.
 */
export async function deleteMeal(token: string, mealId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meals/${mealId}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok && response.status !== 204) {
    throw await toNutritionApiError(response);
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
  token: string,
  request: RecommendationRequest,
): Promise<RecommendationResponse> {
  const response = await fetch(`${API_BASE_URL}/nutrition/recommendations`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as RecommendationResponse;
}

/**
 * Search the curated food library.
 */
export async function searchFoods(
  token: string,
  query: string,
): Promise<FoodOption[]> {
  const search = new URLSearchParams({ query });
  const response = await fetch(
    `${API_BASE_URL}/nutrition/foods?${search.toString()}`,
    {
      headers: { authorization: `Bearer ${token}` },
    },
  );

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  const body = (await response.json()) as { foods: FoodOption[] };
  return body.foods;
}

/**
 * Create a meal plan.
 *
 * The plan is built by the server from the curated library and the
 * constraints of the user: the budget, the time the user has and the meals
 * the plan should carry.
 */
export async function createMealPlan(
  token: string,
  input: {
    period: "DAY" | "WEEK";
    meals: MealType[];
    budgetAmount?: number;
    maxPreparationMinutes?: number;
    weekdayMaxPreparationMinutes?: number;
    weekendMaxPreparationMinutes?: number;
  },
): Promise<MealPlan> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meal-plans`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as MealPlan;
}

/**
 * The meal plans of the user.
 */
export async function listMealPlans(token: string): Promise<MealPlan[]> {
  const response = await fetch(`${API_BASE_URL}/nutrition/meal-plans`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  const body = (await response.json()) as { plans: MealPlan[] };
  return body.plans;
}

/**
 * Replace a planned meal.
 */
export async function replacePlannedMeal(
  token: string,
  planId: string,
  mealId: string,
  reason: MealPlanReplaceRequest["reason"],
): Promise<MealPlan> {
  const response = await fetch(
    `${API_BASE_URL}/nutrition/meal-plans/${planId}/meals/${mealId}/replace`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ reason }),
    },
  );

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as MealPlan;
}

/**
 * Mark a planned meal as eaten.
 */
export async function completePlannedMeal(
  token: string,
  planId: string,
  mealId: string,
  actualMealId?: string | null,
): Promise<MealPlan> {
  const response = await fetch(
    `${API_BASE_URL}/nutrition/meal-plans/${planId}/meals/${mealId}/complete`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ actualMealId: actualMealId ?? null }),
    },
  );

  if (!response.ok) {
    throw await toNutritionApiError(response);
  }

  return (await response.json()) as MealPlan;
}
