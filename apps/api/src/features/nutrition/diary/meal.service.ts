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
  SubscriptionFeature,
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
import { toDataUri } from "../scan/image-hash";

import type { HealthSnapshotRecomputer } from "../../health/health-snapshot.recomputer";
import type { MealPhotoStore } from "../scan/meal-photo.store";
import type { MealNutritionReestimator } from "../scan/meal-reestimation.provider";

/**
 * The paid features the meal service asks about.
 *
 * The service never talks to the billing service: it asks whether a feature
 * is part of the plan of the user, and the guard answers.
 */
export type MealFeatureGuard = {
  isEnabled(userId: string, feature: SubscriptionFeature): Promise<boolean>;
  /**
   * Reserve one unit of the quota of a feature.
   *
   * The recalculation costs an inference, so the quota is reserved before it
   * runs and released when it fails.
   */
  reserve(
    userId: string,
    feature: SubscriptionFeature,
  ): Promise<{ commit: () => Promise<void>; release: () => Promise<void> }>;
};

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
  /**
   * The store of the photos of the meals.
   *
   * It is optional so that the service stays usable without a bucket.
   */
  photoStore?: MealPhotoStore | null;
  /**
   * The recalculator of the nutrition of a meal from its photo.
   *
   * It is optional so that the service stays usable without the model.
   */
  reestimator?: MealNutritionReestimator | null;
  /**
   * The guard of the paid features.
   *
   * The recalculation is a paid feature, so the guard decides whether it may
   * run. It is optional so that the service stays usable without billing.
   */
  guard?: MealFeatureGuard | null;
  /**
   * The recomputer of the materialized health state.
   *
   * It is optional so that the service stays usable without the health
   * feature.
   */
  healthSnapshot?: HealthSnapshotRecomputer | null;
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
  /**
   * The key of the photo of the meal, or `null` for a meal without a photo.
   */
  photoKey?: string | null;
  /** The media type of the photo, or `null` for a meal without a photo. */
  mediaType?: string | null;
  /**
   * The nutrition the AI recalculated from the photo, or `null` when the
   * recalculation did not run.
   */
  aiNutrition?: NutritionSummary | null;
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
   *
   * The photo of the scan becomes the photo of the meal, and the AI
   * recalculates the nutrition from it. The recalculation runs exactly once
   * here, because a meal is created exactly once.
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

    const mealId = generateToken(16);

    const aiNutrition = await this.recalculateNutrition(userId, scan.id);

    const meal = await this.save(userId, {
      id: mealId,
      type: scan.mealType,
      foods,
      scanId,
      source: "SCAN",
      photoKey: scan.imageKey,
      mediaType: this.mediaTypeOf(scan.imageKey),
      aiNutrition,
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
      // The photo of a meal survives an edit of its foods: the photo is
      // what the user took, not what the user edited.
      photoKey: existing.photoKey,
      mediaType: existing.mediaType,
      aiNutrition: existing.aiNutrition,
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
   * Read the photo of a meal of the user.
   *
   * The meal must belong to the user: the photo is health data and it may
   * hold a face, a receipt or a screen.
   *
   * @returns The bytes and the media type of the photo, or `null` when the
   * meal has no photo or when the object was already deleted.
   */
  async readPhoto(
    userId: string,
    mealId: string,
  ): Promise<{ bytes: Uint8Array; mediaType: string } | null> {
    const store = this.ctx.photoStore;

    if (!store) {
      return null;
    }

    // The photo is part of the paid reports, so a plan that does not carry
    // it never reads one. The clients fall back to the placeholder.
    const guard = this.ctx.guard;
    if (guard && !(await guard.isEnabled(userId, "NUTRITION_REPORT"))) {
      return null;
    }

    const meal = await this.ctx.repository.findMealById(userId, mealId);
    if (!meal?.photoKey) {
      return null;
    }

    return store.get({ userId, key: meal.photoKey });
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
    request: MealRequest & { source: MealSource; id?: string },
  ): Promise<Meal> {
    if (request.foods.length === 0) {
      throw nutritionErrors.invalidRequest("A meal needs at least one food.");
    }

    const foods = request.foods.map((food) => this.toMealFood(food));
    const nutrition = sumNutrition(foods.map((food) => food.nutrition));
    const now = this.ctx.now();

    const row = await this.ctx.repository.saveMeal({
      id: request.id ?? generateToken(16),
      userId,
      type: request.type,
      consumedAt: request.consumedAt ?? now.toISOString(),
      source: request.source,
      scanId: request.scanId ?? null,
      nutrition,
      photoKey: request.photoKey ?? null,
      mediaType: request.mediaType ?? null,
      aiNutrition: request.aiNutrition ?? null,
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

    // The state of the user is recomputed right after the event: the target,
    // the balance and the recovery read the same numbers everywhere.
    await this.ctx.healthSnapshot?.recomputeQuietly(userId, "MEAL_LOGGED");

    return this.toMeal(row, foods);
  }

  /**
   * Recalculate the nutrition of a meal from its photo.
   *
   * The recalculation is a paid feature and it runs once per meal, when the
   * meal is logged. It never fails the meal: a refused, unavailable or
   * implausible answer leaves the meal with its curated nutrition and no
   * estimate.
   */
  private async recalculateNutrition(
    userId: string,
    scanId: string,
  ): Promise<NutritionSummary | null> {
    const store = this.ctx.photoStore;
    const reestimator = this.ctx.reestimator;

    if (!store || !reestimator) {
      return null;
    }

    // The recalculation is a paid feature. A user whose plan does not carry
    // it still logs the meal: the meal keeps its curated nutrition and no
    // estimate.
    const guard = this.ctx.guard;
    if (guard && !(await guard.isEnabled(userId, "NUTRITION_REPORT"))) {
      return null;
    }

    // The recalculation costs an inference, so the quota is reserved before
    // it runs and released when it fails.
    const reservation = guard
      ? await guard.reserve(userId, "NUTRITION_REPORT")
      : null;

    try {
      const scan = await this.ctx.repository.findScanById(userId, scanId);
      if (!scan?.imageKey) {
        await reservation?.release();
        return null;
      }

      const photo = await store.get({ userId, key: scan.imageKey });
      if (!photo) {
        await reservation?.release();
        return null;
      }

      const estimates = await reestimator.reestimate(
        {
          imageBase64: toDataUri(photo.bytes, photo.mediaType),
          mediaType: photo.mediaType,
        },
        userId,
      );

      await reservation?.commit();

      if (!estimates || estimates.length === 0) {
        return null;
      }

      // The estimate of the whole meal is the sum of the estimates of its
      // foods, scaled to the portion of each of them.
      return sumNutrition(
        estimates.map((estimate) =>
          scaleToGrams(estimate.per100g, estimate.portionGrams),
        ),
      );
    } catch {
      // The provider error is deliberately not propagated: it can contain
      // the image payload or the provider credentials.
      await reservation?.release();
      return null;
    }
  }

  /**
   * The media type of a photo, read from its key.
   *
   * The key of the object ends with the extension of the media type, so the
   * type is known without reading the object.
   */
  private mediaTypeOf(key: string | null): string | null {
    if (!key) {
      return null;
    }

    const extension = key.split(".").pop()?.toLowerCase();
    switch (extension) {
      case "png":
        return "image/png";
      case "webp":
        return "image/webp";
      case "heic":
        return "image/heic";
      case "jpg":
      default:
        return "image/jpeg";
    }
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
      photoKey: string | null;
      aiNutrition: NutritionSummary | null;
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
      // The photo is never sent as a payload: the client asks the API for
      // it, and the flag tells it whether there is one to ask for.
      hasPhoto: row.photoKey !== null,
      aiNutrition: row.aiNutrition,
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
