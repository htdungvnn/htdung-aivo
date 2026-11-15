import type {
  ConfidenceLevel,
  FoodScan,
  FoodScanCandidate,
  MealType,
  NutritionSummary,
} from "@aivo/types";
import { sumNutrition } from "@aivo/nutrition-content";

import type { NutritionRepository } from "../../../db/types";
import { generateToken } from "../../auth/crypto";
import type { FeatureGuard } from "../../billing/billing.guard";
import { nutritionErrors } from "../nutrition.errors";
import { resolveCandidate } from "../food.service";
import { toDataUri } from "./image-hash";
import type { NutritionVisionProvider } from "./food-vision.provider";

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
};

/** The request of a scan. */
export type ScanRequest = {
  userId: string;
  /** The raw bytes of the photo. */
  imageBytes: Uint8Array;
  /** The media type of the photo, for example `image/jpeg`. */
  mediaType: string;
  mealType: MealType;
};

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
      return this.toFoodScan(existing);
    }

    // The analysis costs an inference, so the quota is reserved before it
    // runs and released when it fails.
    const reservation = this.ctx.guard
      ? await this.ctx.guard.reserve(request.userId, "NUTRITION_SCAN")
      : null;

    let vision;
    try {
      vision = await this.ctx.provider.analyzeFoodImage({
        imageBase64,
        mediaType: request.mediaType,
      });
    } catch {
      // The provider error is deliberately not propagated: it can contain the
      // image payload or the provider credentials.
      await reservation?.release();
      throw nutritionErrors.scanFailed();
    }

    await reservation?.commit();

    const candidates: FoodScanCandidate[] = vision.foods.map(
      (food, position) => {
        const resolved = resolveCandidate({
          name: food.name,
          localName: food.localName,
          estimatedAmount: food.estimatedAmount,
        });

        return {
          id: `candidate_${position}`,
          foodId: resolved.food?.id ?? null,
          name: resolved.name,
          localName: resolved.localName,
          amount: resolved.amount,
          grams: resolved.grams,
          confidence: toConfidenceLevel(
            food.confidence,
            this.ctx.confidenceThreshold,
          ),
          rawConfidence: food.confidence,
          nutrition: resolved.nutrition,
          source: resolved.source,
        };
      },
    );

    const estimatedNutrition = sumNutrition(
      candidates.map((candidate) => candidate.nutrition),
    );
    const confidence = this.overallConfidence(
      candidates,
      vision.mealConfidence,
    );

    const row = await this.ctx.repository.createScan({
      id: generateToken(16),
      userId: request.userId,
      imageHash,
      status: "NEEDS_CONFIRMATION",
      mealType: request.mealType,
      model: this.ctx.provider.lastModel ?? "unknown",
      confidence,
      estimatedNutrition,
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

    return this.toFoodScan(row, candidates);
  }

  /**
   * Read a scan of the user.
   */
  async getScan(userId: string, scanId: string): Promise<FoodScan> {
    const row = await this.ctx.repository.findScanById(userId, scanId);
    if (!row) {
      throw nutritionErrors.scanNotFound();
    }
    return this.toFoodScan(row);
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
      createdAt: row.createdAt,
    };
  }
}
