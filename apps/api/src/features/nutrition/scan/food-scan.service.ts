import type {
  ConfidenceLevel,
  FoodScan,
  FoodScanCandidate,
  MealType,
  NutritionSummary,
  PortionAmount,
} from "@aivo/types";
import {
  normalizeFoodText,
  scaleToGrams,
  sumNutrition,
} from "@aivo/nutrition-content";

import type { FoodEstimateRow, NutritionRepository } from "../../../db/types";
import { generateToken } from "../../auth/crypto";
import type { FeatureGuard } from "../../billing/billing.guard";
import { nutritionErrors } from "../nutrition.errors";
import { resolveCandidate } from "../food.service";
import { toDataUri } from "./image-hash";
import type { MealPhotoStore } from "./meal-photo.store";
import {
  FOOD_ESTIMATE_PROMPT_VERSION,
  type FoodNutritionEstimate,
  type FoodNutritionEstimator,
} from "./food-estimate.provider";
import type {
  FoodVisionResult,
  NutritionVisionProvider,
} from "./food-vision.provider";

/**
 * The number of days a photo of a meal is kept.
 *
 * The bucket expires every object after a month through its lifecycle rule,
 * so the retention of the photo is a month for every plan that keeps it.
 */
export const PHOTO_RETENTION_DAYS = 30;

/**
 * The food scan domain.
 *
 * The scan is a two step flow: the photo is analysed and the result waits for
 * the confirmation of the user. Nothing is written to the diary before the
 * user confirms, so a scan can never silently change the nutrition of a day.
 */

/** The context required to run the food scan service. */
export type FoodScanServiceContext = {
  repository: NutritionRepository;
  provider: NutritionVisionProvider;
  /**
   * The estimator of the foods neither the curated library nor the stored
   * estimates know. Without it such a food keeps no nutrition.
   */
  estimator?: FoodNutritionEstimator | null;
  /** The confidence below which the analysis needs a review. */
  confidenceThreshold: number;
  now: () => Date;
  /** Hash the image so that the same photo is only analysed once. */
  hashImage: (image: string) => Promise<string>;
  /**
   * The guard of the paid features.
   *
   * A photo analysis costs an inference, so it is metered. The guard is
   * optional so that the service stays usable without billing.
   */
  guard?: FeatureGuard | null;
  /**
   * The store of the photos of the meals.
   *
   * The photo is the input of the recalculation of the nutrition and it is
   * shown in the reports, so it is kept. The store is optional so that the
   * service stays usable without a bucket.
   */
  photoStore?: MealPhotoStore | null;
};

/** The request of a scan. */
export type ScanRequest = {
  userId: string;
  /** The raw bytes of the photo. */
  imageBytes: Uint8Array;
  /** The media type of the photo, for example `image/jpeg`. */
  mediaType: string;
  mealType: MealType;
  /**
   * The retention of the photo of the user.
   *
   * The routes read it from the plan of the user, so the answer tells the
   * truth about what happens to the photo.
   */
  photoRetention?: PhotoRetention | null;
};

/**
 * What the plan of the user does with the photo of a meal.
 *
 * The retention is the number of days the photo is kept: it is `0` when the
 * photo is dropped right away.
 */
export type PhotoRetention = {
  /** True when the photo of the scan is kept. */
  kept: boolean;
  /** The number of days the photo is kept. */
  days: number | null;
};

/** The values of a stored or a fresh estimate the scan uses. */
type FoodEstimateValues = Pick<
  FoodEstimateRow,
  "per100g" | "typicalServingGrams"
>;

/** The normalized names a food may be stored under, the local name first. */
function nameKeysOf(food: { name: string; localName: string | null }): string[] {
  return [food.localName, food.name]
    .filter((value): value is string => value !== null && value.trim().length > 0)
    .map(normalizeFoodText);
}

/** The estimate of a food, by any of its names. */
function estimateOf(
  estimates: Map<string, FoodEstimateValues>,
  food: { name: string; localName: string | null },
): FoodEstimateValues | null {
  for (const key of nameKeysOf(food)) {
    const estimate = estimates.get(key);
    if (estimate) {
      return estimate;
    }
  }
  return null;
}

/**
 * The weight of a portion of an estimated food.
 *
 * A portion in grams is kept. A bowl, a plate, a cup or a piece is a number
 * of typical servings of the estimate.
 */
function estimatedGrams(
  amount: PortionAmount,
  estimate: FoodEstimateValues,
): number {
  if (amount.unit === "GRAM") {
    return amount.value;
  }
  return Math.round(amount.value * estimate.typicalServingGrams);
}

/**
 * Turn a raw confidence into a product level classification.
 *
 * The user never sees a meaningless precision such as `87.3481%`; they see
 * whether they can trust the result at a glance. The band between "high" and
 * "unable" is half the threshold, so a result that is clearly recognised but
 * not certain still reaches the user as something they can correct.
 */
export function toConfidenceLevel(
  rawConfidence: number,
  threshold: number,
): ConfidenceLevel {
  if (rawConfidence >= threshold) {
    return "HIGH";
  }
  if (rawConfidence >= threshold * 0.5) {
    return "NEEDS_REVIEW";
  }
  return "UNABLE_TO_ESTIMATE";
}

/**
 * The food scan service.
 */
export class FoodScanService {
  constructor(private readonly ctx: FoodScanServiceContext) {}

  /**
   * Analyse a photo of a meal.
   *
   * The same photo is only analysed once: a repeated upload returns the
   * existing scan instead of running a second inference.
   */
  async analyze(request: ScanRequest): Promise<FoodScan> {
    const imageBase64 = toDataUri(request.imageBytes, request.mediaType);
    const imageHash = await this.ctx.hashImage(imageBase64);

    const existing = await this.ctx.repository.findScanByImageHash(
      request.userId,
      imageHash,
    );
    if (existing) {
      return this.toFoodScan(existing, undefined, request.photoRetention);
    }

    /*
     * The photo is metered by the daily quota of the plan, so the unit is
     * reserved before the analysis runs: a user who used up the quota never
     * pays for an inference whose photo cannot be stored.
     */
    const photoReservation = await this.reservePhotoQuota(request.userId);

    // The analysis costs an inference, so the quota is reserved before it
    // runs and released when it fails.
    let reservation: Awaited<ReturnType<FeatureGuard["reserve"]>> | null = null;

    try {
      reservation = this.ctx.guard
        ? await this.ctx.guard.reserve(request.userId, "NUTRITION_SCAN")
        : null;
    } catch (error) {
      // The scan itself is refused, so the unit of the photo is given back.
      await photoReservation?.release();
      throw error;
    }

    let vision;
    try {
      vision = await this.ctx.provider.analyzeFoodImage(
        { imageBase64, mediaType: request.mediaType },
        request.userId,
      );
    } catch {
      // The provider error is deliberately not propagated: it can contain the
      // image payload or the provider credentials.
      await reservation?.release();
      await photoReservation?.release();
      throw nutritionErrors.scanFailed();
    }

    await reservation?.commit();

    const scanId = generateToken(16);

    // The photo is kept: it is the input of the recalculation of the
    // nutrition and it is shown in the reports and in the dish history. A
    // failed upload never fails the scan: the scan is still useful without
    // its photo.
    const imageKey = await this.storePhoto(request, scanId, photoReservation);

    /*
     * The scan is stored even when the photo could not be kept, so the unit
     * of the quota is released. The scan itself is still useful.
     */
    if (!imageKey) {
      await photoReservation?.release();
    }

    // The data first: the curated library, then the estimates every user
    // shares. Only a food found nowhere goes to the estimator.
    const resolvedFoods = vision.foods.map((food) => ({
      food,
      resolved: resolveCandidate({
        name: food.name,
        localName: food.localName,
        estimatedAmount: food.estimatedAmount,
      }),
    }));
    const estimates = await this.estimatesFor(
      resolvedFoods
        .filter((entry) => entry.resolved.food === null)
        .map((entry) => entry.food),
      request.userId,
    );

    const candidates: FoodScanCandidate[] = resolvedFoods.map(
      ({ food, resolved }, position) => {
        const level = toConfidenceLevel(
          food.confidence,
          this.ctx.confidenceThreshold,
        );
        const estimate =
          resolved.food === null ? estimateOf(estimates, food) : null;

        if (estimate) {
          const grams = estimatedGrams(food.estimatedAmount, estimate);

          return {
            id: `candidate_${position}`,
            foodId: null,
            name: resolved.name,
            localName: resolved.localName,
            amount: resolved.amount,
            grams,
            // An estimate always waits for the confirmation of the user.
            confidence: level === "HIGH" ? "NEEDS_REVIEW" : level,
            rawConfidence: food.confidence,
            nutrition: scaleToGrams(estimate.per100g, grams),
            source: "AI_ESTIMATED",
          };
        }

        return {
          id: `candidate_${position}`,
          foodId: resolved.food?.id ?? null,
          name: resolved.name,
          localName: resolved.localName,
          amount: resolved.amount,
          grams: resolved.grams,
          confidence: level,
          rawConfidence: food.confidence,
          nutrition: resolved.nutrition,
          source: resolved.source,
        };
      },
    );

    const estimatedNutrition = sumNutrition(
      candidates.map((candidate) => candidate.nutrition),
    );
    const measured = this.overallConfidence(
      candidates,
      vision.mealConfidence,
    );
    const confidence =
      measured === "HIGH" &&
      candidates.some((candidate) => candidate.source === "AI_ESTIMATED")
        ? "NEEDS_REVIEW"
        : measured;

    const row = await this.ctx.repository.createScan({
      id: scanId,
      userId: request.userId,
      imageHash,
      status: "NEEDS_CONFIRMATION",
      mealType: request.mealType,
      model: this.ctx.provider.lastModel ?? "unknown",
      confidence,
      estimatedNutrition,
      imageKey,
      candidates: candidates.map((candidate, position) => ({
        foodId: candidate.foodId,
        name: candidate.name,
        localName: candidate.localName,
        amountValue: candidate.amount.value,
        amountUnit: candidate.amount.unit,
        grams: candidate.grams,
        rawConfidence: candidate.rawConfidence,
        confidence: candidate.confidence,
        nutrition: candidate.nutrition,
        nutritionSource: candidate.source,
        position: candidates.indexOf(candidate),
      })),
      now: this.ctx.now().toISOString(),
    });

    return this.toFoodScan(row, candidates, request.photoRetention);
  }

  /**
   * Reserve one unit of the daily photo quota of the plan.
   *
   * The photo is the paid part of the scan: it is kept for the reports and
   * for the history of the dish, and it costs an object of the bucket and an
   * inference. The quota is therefore daily, and it is reserved here, before
   * the analysis runs.
   *
   * A plan that does not carry the feature keeps the scan: the photo is
   * analysed and dropped, and no unit is reserved.
   *
   * @returns The reservation of the unit, or `null` when the plan of the
   * user does not carry the photos.
   * @throws SubscriptionError when the daily quota of the plan is exhausted.
   * The refusal is a paywall: the user has to wait for the day to reset or
   * to upgrade.
   */
  private async reservePhotoQuota(
    userId: string,
  ): Promise<{ commit: () => Promise<void>; release: () => Promise<void> } | null> {
    const guard = this.ctx.guard;

    // Without billing the service stays usable: the photo is kept and no
    // quota is consumed.
    if (!guard) {
      return {
        commit: async () => undefined,
        release: async () => undefined,
      };
    }

    if (!(await guard.isEnabled(userId, "NUTRITION_REPORT"))) {
      return null;
    }

    return guard.reserve(userId, "NUTRITION_REPORT");
  }

  /**
   * Keep the photo of a scan.
   *
   * The photo is only kept for a plan that carries the feature: a Free plan
   * analyses the photo and drops it, so no object of the bucket is paid for
   * and no unit of the daily quota is consumed.
   *
   * A failed upload never fails the scan: the analysis of the photo is
   * already done, and the scan is still useful without its picture.
   *
   * @returns The key of the stored object, or `null` when the photo could
   * not be stored.
   */
  private async storePhoto(
    request: ScanRequest,
    scanId: string,
    reservation: { commit: () => Promise<void> } | null,
  ): Promise<string | null> {
    const store = this.ctx.photoStore;

    // The plan does not carry the photos, so the photo is dropped.
    if (!store || !reservation) {
      return null;
    }

    try {
      const key = await store.put({
        userId: request.userId,
        mealId: scanId,
        bytes: request.imageBytes,
        mediaType: request.mediaType,
      });

      // The photo is stored, so the unit of the quota is consumed.
      await reservation.commit();

      return key;
    } catch {
      return null;
    }
  }

  /**
   * The estimates of the foods the curated library does not know.
   *
   * The stored estimates are read first, in one query. The foods without one
   * go to the estimator in one request, and its plausible answers are stored
   * for every user. A failed estimate leaves the food without nutrition,
   * which the user completes by hand: the scan itself never fails because of
   * it.
   */
  private async estimatesFor(
    foods: FoodVisionResult["foods"],
    userId: string,
  ): Promise<Map<string, FoodEstimateValues>> {
    const estimates = new Map<string, FoodEstimateValues>();

    if (foods.length === 0) {
      return estimates;
    }

    const keys = [...new Set(foods.flatMap(nameKeysOf))];
    for (const row of await this.ctx.repository.findFoodEstimates(keys)) {
      estimates.set(row.nameKey, row);
    }

    const missing = foods.filter((food) => !estimateOf(estimates, food));
    const estimator = this.ctx.estimator;

    if (missing.length === 0 || !estimator) {
      return estimates;
    }

    let answered: FoodNutritionEstimate[] | null = null;
    try {
      answered = await estimator.estimate(
        missing.map((food) => ({ name: food.name, localName: food.localName })),
        userId,
      );
    } catch {
      answered = null;
    }

    if (!answered || answered.length === 0) {
      return estimates;
    }

    const now = this.ctx.now().toISOString();
    const rows = answered.map((estimate) => ({
      nameKey: normalizeFoodText(estimate.name),
      name: estimate.name,
      per100g: estimate.per100g,
      typicalServingGrams: estimate.typicalServingGrams,
      source: "AI_ESTIMATED" as const,
      promptVersion: FOOD_ESTIMATE_PROMPT_VERSION,
      now,
    }));

    await this.ctx.repository.saveFoodEstimates(rows);

    for (const row of rows) {
      if (!estimates.has(row.nameKey)) {
        estimates.set(row.nameKey, row);
      }
    }

    return estimates;
  }

  /**
   * Read a scan of the user.
   */
  async getScan(
    userId: string,
    scanId: string,
    retention?: PhotoRetention | null,
  ): Promise<FoodScan> {
    const row = await this.ctx.repository.findScanById(userId, scanId);
    if (!row) {
      throw nutritionErrors.scanNotFound();
    }
    return this.toFoodScan(row, undefined, retention);
  }

  /**
   * The confidence of the scan as a whole.
   *
   * A scan with no food at all is not usable, so it is reported as an
   * estimate that could not be made.
   */
  private overallConfidence(
    candidates: FoodScanCandidate[],
    mealConfidence: number,
  ): ConfidenceLevel {
    if (candidates.length === 0) {
      return "UNABLE_TO_ESTIMATE";
    }
    if (mealConfidence >= this.ctx.confidenceThreshold) {
      return "HIGH";
    }
    if (mealConfidence >= this.ctx.confidenceThreshold * 0.5) {
      return "NEEDS_REVIEW";
    }
    return "UNABLE_TO_ESTIMATE";
  }

  /**
   * Map a stored scan onto the public shape.
   */
  private async toFoodScan(
    row: {
      id: string;
      userId: string;
      status: "NEEDS_CONFIRMATION" | "CONFIRMED" | "FAILED";
      mealType: MealType;
      model: string;
      confidence: ConfidenceLevel;
      estimatedNutrition: NutritionSummary;
      createdAt: string;
    },
    candidates?: FoodScanCandidate[],
    retention?: PhotoRetention | null,
  ): Promise<FoodScan> {
    const stored =
      candidates ??
      (await this.ctx.repository.listScanCandidates(row.id)).map(
        (candidate) => ({
          id: candidate.id,
          foodId: candidate.foodId,
          name: candidate.name,
          localName: candidate.localName,
          amount: { value: candidate.amountValue, unit: candidate.amountUnit },
          grams: candidate.grams,
          confidence: candidate.confidence,
          rawConfidence: candidate.rawConfidence,
          nutrition: candidate.nutrition,
          source: candidate.nutritionSource,
        }),
      );

    return {
      id: row.id,
      userId: row.userId,
      status: row.status,
      mealType: row.mealType,
      candidates: stored,
      estimatedNutrition: row.estimatedNutrition,
      confidence: row.confidence,
      model: row.model,
      photoKept: retention?.kept === true,
      photoRetentionDays: retention?.days ?? null,
      createdAt: row.createdAt,
    };
  }
}
