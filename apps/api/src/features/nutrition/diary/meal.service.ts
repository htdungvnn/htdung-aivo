import type {
  DailyNutrition,
  Meal,
  MealFood,
  MealSource,
  MealType,
  NutritionSource,
  NutritionSummary,
  NutritionTarget,
  PortionAmount,
} from "@aivo/types";
import {
  FOOD_BY_ID,
  remainingNutrition,
  scaleToGrams,
  sumNutrition,
} from "@aivo/nutrition-content";

import type { NutritionRepository } from "../../../db/types";
import { generateToken } from "../../auth/crypto";
import { searchFoods } from "../food.service";
import type { CuratedFood } from "@aivo/nutrition-content";
import { nutritionErrors } from "../nutrition.errors";
import { NutritionTargetService } from "../target.service";

/**
 * The meal diary domain.
 *
 * The diary is the record of what the user actually ate. A scan only becomes
 * a meal when the user confirms it, and the nutrition of a meal is always the
 * sum of the nutrition of its foods, so an edit can never leave the diary
 * inconsistent.
 */

/** The context required to run the meal service. */
export type MealServiceContext = {
  repository: NutritionRepository;
  targetService: NutritionTargetService;
  now: () => Date;
};

/** A food the user confirmed or edited. */
export type MealFoodInput = {
  foodId?: string;
  name: string;
  amount: PortionAmount;
  grams: number;
  source?: NutritionSource;
};

/** The request of a meal. */
export type MealRequest = {
  type: MealType;
  consumedAt?: string;
  foods: MealFoodInput[];
  scanId?: string;
};

/**
 * The meal diary service.
 */
export class MealService {
  constructor(private readonly ctx: MealServiceContext) {}

  /**
   * Log a meal from a confirmed scan.
   *
   * The scan must belong to the user and must still be waiting for a
   * confirmation.
   */
  async confirmScan(
    userId: string,
    scanId: string,
    foods: MealFoodInput[],
  ): Promise<Meal> {
    const scan = await this.ctx.repository.findScanById(userId, scanId);
    if (!scan) {
      throw nutritionErrors.scanNotFound();
    }
    if (scan.status !== "NEEDS_CONFIRMATION") {
      throw nutritionErrors.invalidRequest(
        "That scan has already been confirmed.",
      );
    }

    const meal = await this.save(userId, {
      type: scan.mealType,
      foods,
      scanId,
      source: "SCAN",
    });

    await this.ctx.repository.markScanConfirmed(
      userId,
      scan.id,
      this.ctx.now().toISOString(),
    );

    return meal;
  }

  /**
   * Log a meal the user entered by hand.
   */
  async createManual(userId: string, request: MealRequest): Promise<Meal> {
    return this.save(userId, { ...request, source: "MANUAL" });
  }

  /**
   * Update the foods of a meal.
   */
  async update(
    userId: string,
    mealId: string,
    request: MealRequest,
  ): Promise<Meal> {
    const existing = await this.ctx.repository.findMealById(userId, mealId);
    if (!existing) {
      throw nutritionErrors.mealNotFound();
    }

    const foods = request.foods.map((food) => this.toMealFood(food));
    const nutrition = sumNutrition(foods.map((food) => food.nutrition));

    const row = await this.ctx.repository.saveMeal({
      id: existing.id,
      userId,
      type: request.type ?? existing.type,
      consumedAt: request.consumedAt ?? existing.consumedAt,
      source: existing.source,
      scanId: existing.scanId,
      nutrition,
      foods: foods.map((food, position) => ({
        name: food.name,
        nameEn: food.nameEn,
        amountValue: food.amount.value,
        amountUnit: food.amount.unit,
        grams: food.grams,
        nutrition: food.nutrition,
        nutritionSource: food.source,
        confidence: food.confidence,
        position,
      })),
      now: this.ctx.now().toISOString(),
    });

    return this.toMeal(row, foods);
  }

  /**
   * Delete a meal.
   */
  async delete(userId: string, mealId: string): Promise<void> {
    const deleted = await this.ctx.repository.deleteMeal(userId, mealId);
    if (!deleted) {
      throw nutritionErrors.mealNotFound();
    }
  }

  /**
   * The nutrition of a day.
   *
   * The meals are grouped by the local date of the user, so a meal that was
   * eaten at 23:30 belongs to that day and not to the next one.
   */
  async getToday(userId: string, date: string): Promise<DailyNutrition> {
    const meals = await this.ctx.repository.listMealsByUser(userId);
    const consumed = sumNutrition(
      meals
        .filter((meal) => localDate(meal.consumedAt) === date)
        .map((meal) => meal.nutrition),
    );

    const target = await this.ctx.targetService.getTarget(userId, date);

    return {
      date,
      consumed,
      target,
      remaining: target ? remainingFromTarget(target, consumed) : null,
    };
  }

  /**
   * The meals of the user in a date range, newest first.
   */
  async listHistory(userId: string, from: string, to: string): Promise<Meal[]> {
    const meals = await this.ctx.repository.listMealsByUser(userId);

    const inRange = meals.filter((meal) => {
      const date = localDate(meal.consumedAt);
      return date >= from && date <= to;
    });

    return Promise.all(inRange.map((meal) => this.toMeal(meal, undefined)));
  }

  /**
   * The curated foods that match a search term.
   *
   * The manual entry flow uses it, so a user can always correct a failed AI
   * recognition.
   */
  async searchFoods(query: string): Promise<CuratedFood[]> {
    return searchFoods(query);
  }

  /**
   * Store a meal.
   */
  private async save(
    userId: string,
    request: MealRequest & { source: MealSource },
  ): Promise<Meal> {
    if (request.foods.length === 0) {
      throw nutritionErrors.invalidRequest("A meal needs at least one food.");
    }

    const foods = request.foods.map((food) => this.toMealFood(food));
    const nutrition = sumNutrition(foods.map((food) => food.nutrition));
    const now = this.ctx.now();

    const row = await this.ctx.repository.saveMeal({
      id: generateToken(16),
      userId,
      type: request.type,
      consumedAt: request.consumedAt ?? now.toISOString(),
      source: request.source,
      scanId: request.scanId ?? null,
      nutrition,
      foods: foods.map((food, position) => ({
        name: food.name,
        nameEn: food.nameEn,
        amountValue: food.amount.value,
        amountUnit: food.amount.unit,
        grams: food.grams,
        nutrition: food.nutrition,
        nutritionSource: food.source,
        confidence: food.confidence,
        position,
      })),
      now: now.toISOString(),
    });

    return this.toMeal(row, foods);
  }

  /**
   * Turn a confirmed food into the food of a meal.
   *
   * A food that names a curated food takes its nutrition from the library, so
   * the user cannot log a made up calorie value. A food that names nothing
   * keeps the values the client sent, but is marked as entered by the user.
   */
  private toMealFood(input: MealFoodInput): MealFood {
    const curated = input.foodId ? FOOD_BY_ID.get(input.foodId) : undefined;

    if (curated) {
      const nutrition = scaleToGrams(curated.per100g, input.grams);
      return {
        id: curated.id,
        name: curated.name,
        nameEn: curated.nameEn,
        amount: input.amount,
        grams: input.grams,
        nutrition,
        source: "AIVO_CURATED",
        confidence: null,
      };
    }

    return {
      id: input.foodId ?? input.name,
      name: input.name,
      nameEn: null,
      amount: input.amount,
      grams: input.grams,
      nutrition: {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0,
      },
      source: input.source ?? "USER_ENTERED",
      confidence: null,
    };
  }

  /**
   * Map a stored meal onto the public shape.
   */
  private async toMeal(
    row: {
      id: string;
      userId: string;
      type: MealType;
      consumedAt: string;
      source: MealSource;
      scanId: string | null;
      nutrition: NutritionSummary;
      createdAt: string;
    },
    foods?: MealFood[],
  ): Promise<Meal> {
    const stored =
      foods ??
      (await this.ctx.repository.listMealFoods(row.id)).map((food) => ({
        id: food.id,
        name: food.name,
        nameEn: food.nameEn,
        amount: { value: food.amountValue, unit: food.amountUnit },
        grams: food.grams,
        nutrition: food.nutrition,
        source: food.nutritionSource,
        confidence: food.confidence,
      }));

    return {
      id: row.id,
      userId: row.userId,
      type: row.type,
      consumedAt: row.consumedAt,
      foods: stored,
      nutrition: row.nutrition,
      source: row.source,
      scanId: row.scanId,
      createdAt: row.createdAt,
    };
  }
}

/**
 * The local date of an ISO timestamp.
 *
 * The API stores the timestamps in UTC, but the diary belongs to the local day
 * of the user, so the date is read in the timezone of the client.
 */
export function localDate(isoTimestamp: string, timeZone?: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp.slice(0, 10);
  }
  if (!timeZone) {
    return date.toISOString().slice(0, 10);
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * The nutrition that is left for the day.
 */
function remainingFromTarget(
  target: NutritionTarget,
  consumed: NutritionSummary,
): NutritionSummary {
  return remainingNutrition(
    {
      calories: target.calories,
      protein: target.proteinGrams,
      carbohydrates: target.carbohydrateGrams,
      fat: target.fatGrams,
      fiber: target.fiberGrams,
    },
    consumed,
  );
}
