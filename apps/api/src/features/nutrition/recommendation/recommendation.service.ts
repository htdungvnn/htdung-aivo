import type {
  MealImage,
  MealRecommendation,
  MealType,
  NutritionSummary,
  RecommendationNoticeCode,
  RecommendationReason,
  RecommendationResponse,
} from "@aivo/types";
import { coversRemainingCalories } from "@aivo/analytics";
import { MEALS, mealNutrition } from "@aivo/nutrition-content";
import type { CuratedMeal } from "@aivo/nutrition-content";

import type {
  CatalogRepository,
  NutritionRepository,
  OnboardingRepository,
} from "../../../db/types";
import type { FeatureGuard } from "../../billing/billing.guard";
import { nutritionErrors } from "../nutrition.errors";
import { NutritionTargetService } from "../target.service";
import { MealService } from "../diary/meal.service";

/**
 * The recommendation domain.
 *
 * A recommendation is a constrained ranking problem, not a creative one. The
 * candidates come from the curated library, the hard constraints are enforced
 * in code, and the ranking is deterministic: the same day and the same
 * filters always produce the same order.
 *
 * The language model is never asked to decide whether an allergy may be
 * ignored and never asked to invent a calorie count or a price.
 */

/** The context required to run the recommendation service. */
export type RecommendationServiceContext = {
  repository: NutritionRepository;
  onboardingRepository: OnboardingRepository;
  targetService: NutritionTargetService;
  mealService: MealService;
  now: () => Date;
  /**
   * The catalog of the common data of the product.
   *
   * The catalog holds the images of the dishes. It is optional so that the
   * service stays usable without it: a dish without a picture is still a
   * valid recommendation.
   */
  catalogRepository?: CatalogRepository | null;
  /**
   * The guard of the paid features.
   *
   * A recommendation costs an inference, so it is metered. The guard is
   * optional so that the service stays usable without billing.
   */
  guard?: FeatureGuard | null;
};

/** The request of a recommendation. */
export type RecommendationRequest = {
  mealType: MealType;
  budgetAmount?: number;
  maxTimeMinutes?: number;
  cookingPreference?: "COOK" | "BUY" | "EITHER";
  excludeMealIds?: string[];
};

/**
 * The restrictions of the user, read from the onboarding profile.
 *
 * The restrictions are a hard constraint: a dish that contains an allergen the
 * user reported can never be recommended.
 */
export type UserRestrictions = {
  /** The allergens the user must avoid, in lower case. */
  allergens: string[];
  /** The dietary tags the user asked for. */
  requiredDiet: string[];
};

/**
 * The recommendation service.
 */
export class RecommendationService {
  constructor(private readonly ctx: RecommendationServiceContext) {}

  /**
   * The meal recommendations for the next meal.
   */
  async recommend(
    userId: string,
    request: RecommendationRequest,
  ): Promise<RecommendationResponse> {
    // A recommendation costs an inference, so the quota is reserved before it
    // runs and released when it fails.
    const reservation = this.ctx.guard
      ? await this.ctx.guard.reserve(userId, "MEAL_RECOMMENDATION")
      : null;

    try {
      const response = await this.rank(userId, request);

      await reservation?.commit();

      return response;
    } catch (error) {
      await reservation?.release();
      throw error;
    }
  }

  /**
   * Rank the meals of the library for the user.
   */
  private async rank(
    userId: string,
    request: RecommendationRequest,
  ): Promise<RecommendationResponse> {
    const date = new Date(this.ctx.now()).toISOString().slice(0, 10);
    const today = await this.ctx.mealService.getToday(userId, date);

    const target = today.target;
    if (!target) {
      throw nutritionErrors.noTarget(
        "AIVO doesn't have a nutrition target for you yet. Finish your plan first.",
      );
    }

    const remaining: NutritionSummary = today.remaining ?? {
      calories: target.calories,
      protein: target.proteinGrams,
      carbohydrates: target.carbohydrateGrams,
      fat: target.fatGrams,
      fiber: target.fiberGrams,
    };

    const restrictions = await this.readRestrictions(userId);
    const excluded = new Set(request.excludeMealIds ?? []);

    const candidates = MEALS.filter((meal) => {
      if (excluded.has(meal.id)) {
        return false;
      }
      if (!meal.mealTypes.includes(request.mealType)) {
        return false;
      }
      return this.satisfiesHardConstraints(meal, request, restrictions);
    });

    const ranked = candidates
      .map((meal) => ({
        meal,
        score: this.score(meal, remaining, request, restrictions),
      }))
      .sort((a, b) => b.score - a.score || a.meal.id.localeCompare(b.meal.id))
      .slice(0, 5);

    // The images are read once for the dishes that are actually shown, so a
    // request never loads the whole catalog.
    const images = await this.readImages(ranked.map(({ meal }) => meal.id));

    return {
      remaining,
      recommendations: ranked.map(({ meal, score }) => ({
        ...this.toRecommendation(meal, score, remaining, request),
        image: images.get(meal.id) ?? null,
      })),
      infeasible: ranked.length === 0,
      notice: ranked.length === 0 ? this.explainInfeasibility(request) : null,
    };
  }

  /**
   * The images of the dishes, by the id of the dish.
   *
   * A dish without a picture is simply absent from the map, so the caller
   * reads `null` and the clients draw a placeholder instead of a broken
   * picture.
   */
  private async readImages(
    mealIds: string[],
  ): Promise<Map<string, MealImage>> {
    const catalog = this.ctx.catalogRepository;

    if (!catalog || mealIds.length === 0) {
      return new Map();
    }

    const rows = await catalog.listMealImages(mealIds);

    return new Map(
      rows.map((row) => [
        row.mealId,
        {
          url: row.publicUrl,
          mediaType: row.mediaType,
          width: row.width,
          height: row.height,
        } satisfies MealImage,
      ]),
    );
  }

  /**
   * The hard constraints of a candidate.
   *
   * A candidate that violates one of them is never returned, even when the
   * ranking would love it.
   */
  private satisfiesHardConstraints(
    meal: CuratedMeal,
    request: RecommendationRequest,
    restrictions: UserRestrictions,
  ): boolean {
    // The budget is a hard constraint when the user gave one.
    if (
      request.budgetAmount !== undefined &&
      meal.priceVnd > request.budgetAmount
    ) {
      return false;
    }

    // The preparation time is a hard constraint when the user gave one.
    if (
      request.maxTimeMinutes !== undefined &&
      meal.prepMinutes > request.maxTimeMinutes
    ) {
      return false;
    }

    // The allergens of the user are a hard constraint.
    const mealAllergens = meal.allergens.map((allergen) =>
      allergen.toLowerCase(),
    );
    const hitsAllergen = restrictions.allergens.some((allergen) =>
      mealAllergens.some((mealAllergen) => mealAllergen.includes(allergen)),
    );
    if (hitsAllergen) {
      return false;
    }

    // The diet of the user is a hard constraint.
    const hasRequiredDiet = restrictions.requiredDiet.every((tag) =>
      meal.diet.map((entry) => entry.toLowerCase()).includes(tag.toLowerCase()),
    );
    if (!hasRequiredDiet) {
      return false;
    }

    return true;
  }

  /**
   * The score of a candidate.
   *
   * The score is only used to order the candidates that already satisfy every
   * hard constraint, so it never trades a hard constraint away.
   */
  private score(
    meal: CuratedMeal,
    remaining: NutritionSummary,
    request: RecommendationRequest,
    restrictions: UserRestrictions,
  ): number {
    const nutrition = mealNutrition(meal);
    let score = 0;

    // How close the calories are to what is left for the day.
    if (remaining.calories > 0) {
      const deviation =
        Math.abs(nutrition.calories - remaining.calories) / remaining.calories;
      score += Math.max(0, 1 - deviation) * 40;
    }

    // The protein of the meal relative to the protein that is left.
    if (remaining.protein > 0) {
      const proteinRatio = Math.min(1, nutrition.protein / remaining.protein);
      score += proteinRatio * 25;
    }

    // A meal that fits the time the user has.
    if (request.maxTimeMinutes !== undefined && request.maxTimeMinutes > 0) {
      const timeRatio =
        1 - Math.min(1, meal.prepMinutes / request.maxTimeMinutes);
      score += timeRatio * 15;
    }

    // A meal that fits the budget.
    if (request.budgetAmount !== undefined && request.budgetAmount > 0) {
      const costRatio = 1 - Math.min(1, meal.priceVnd / request.budgetAmount);
      score += costRatio * 10;
    }

    // A high protein meal is a good match for a high protein target.
    if (restrictions.requiredDiet.includes("high_protein")) {
      score += nutrition.protein >= 20 ? 10 : 0;
    }

    return score;
  }

  /**
   * Build the recommendation of a candidate.
   *
   * The image is not decided here: it is read from the catalog once for the
   * dishes that are shown, so the ranking never touches the database.
   */
  private toRecommendation(
    meal: CuratedMeal,
    score: number,
    remaining: NutritionSummary,
    request: RecommendationRequest,
  ): Omit<MealRecommendation, "image"> {
    const nutrition = mealNutrition(meal);
    const reasons: RecommendationReason[] = [];

    if (nutrition.protein >= 20) {
      reasons.push("HIGH_PROTEIN");
    }
    // The dish is said to use up the remaining calories only when it is close
    // to them: a 693 kcal dish does not use up 2,265 kcal.
    if (coversRemainingCalories(nutrition.calories, remaining.calories)) {
      reasons.push("FITS_REMAINING_CALORIES");
    }
    if (
      request.budgetAmount !== undefined &&
      meal.priceVnd <= request.budgetAmount
    ) {
      reasons.push("WITHIN_BUDGET");
    }
    if (
      request.maxTimeMinutes !== undefined &&
      meal.prepMinutes <= request.maxTimeMinutes
    ) {
      reasons.push("READY_QUICKLY");
    }
    if (meal.diet.length > 0) {
      reasons.push("MATCHES_DIET");
    }

    return {
      id: meal.id,
      name: meal.name,
      nameEn: meal.nameEn,
      nutrition,
      price: {
        amount: meal.priceVnd,
        currency: "VND",
        source: "CURATED_ESTIMATE",
        observedAt: meal.priceObservedAt,
      },
      prepMinutes: meal.prepMinutes,
      reasons,
      score: Math.round(score * 10) / 10,
    };
  }

  /**
   * The reason why nothing could be recommended.
   *
   * The API answers with a stable code instead of a sentence, so the client
   * can render the explanation in the language of the user. The code names
   * the constraint the user can relax, so the empty state is a direction
   * instead of a dead end.
   */
  private explainInfeasibility(
    request: RecommendationRequest,
  ): RecommendationNoticeCode {
    if (request.budgetAmount !== undefined) {
      return "NO_MATCH_WITH_BUDGET";
    }
    if (request.maxTimeMinutes !== undefined) {
      return "NO_MATCH_WITH_TIME";
    }
    return "NO_MATCH";
  }

  /**
   * Read the restrictions of the user.
   *
   * The restrictions come from the onboarding profile, which the user filled
   * in themselves, and from the explicit preferences they saved. AIVO never
   * infers a dietary or health condition from the behaviour of the user.
   */
  private async readRestrictions(userId: string): Promise<UserRestrictions> {
    const preferences = await this.ctx.repository.listFoodPreferences(userId);
    const avoided = preferences
      .filter((preference) => preference.kind === "AVOID")
      .map((preference) => preference.value.toLowerCase());

    const profile = await this.ctx.onboardingRepository.findProfile(userId);
    const declared = (profile?.data.dietaryRestrictions ?? []).map((value) =>
      value.toLowerCase(),
    );

    const diet: string[] = [];
    if (profile?.data.nutritionStyle === "VEGETARIAN") {
      diet.push("vegetarian");
    }
    if (profile?.data.nutritionStyle === "VEGAN") {
      diet.push("vegan");
    }

    return {
      allergens: [...declared, ...avoided],
      requiredDiet: diet,
    };
  }
}
