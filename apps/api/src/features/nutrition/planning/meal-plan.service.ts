import type {
  Currency,
  MealImage,
  MealPlan,
  MealPlanDay,
  MealPlanMeal,
  MealType,
  NutritionSummary,
  PriceInfo,
} from "@aivo/types";
import { MEALS, MEAL_BY_ID, mealNutrition } from "@aivo/nutrition-content";
import type { CuratedMeal } from "@aivo/nutrition-content";

import type {
  CatalogRepository,
  NutritionRepository,
  OnboardingRepository,
} from "../../../db/types";
import { generateToken } from "../../auth/crypto";
import type { FeatureGuard } from "../../billing/billing.guard";
import { nutritionErrors } from "../nutrition.errors";
import { NutritionTargetService } from "../target.service";
import { buildPlan } from "./meal-plan.optimizer";
import type { PlanRequest } from "./meal-plan.optimizer";

/**
 * The meal plan domain.
 *
 * A plan is a proposal, not a diary entry: it says what the user could eat.
 * The diary only changes when the user actually eats a meal, and the plan
 * records what really happened so that the diary stays honest.
 */

/** The context required to run the meal plan service. */
export type MealPlanServiceContext = {
  repository: NutritionRepository;
  onboardingRepository: OnboardingRepository;
  targetService: NutritionTargetService;
  now: () => Date;
  /**
   * The catalog of the common data of the product.
   *
   * The catalog holds the pictures of the dishes. It is optional so that the
   * service stays usable without it: a dish without a picture is still a
   * valid dish of a plan.
   */
  catalogRepository?: CatalogRepository | null;
  /**
   * The guard of the paid features.
   *
   * A meal plan costs an inference, so it is metered. The guard is optional
   * so that the service stays usable without billing.
   */
  guard?: FeatureGuard | null;
};

/** The request of a plan, as it comes from the client. */
export type MealPlanRequest = {
  period: "DAY" | "WEEK";
  budgetAmount?: number;
  maxPreparationMinutes?: number;
  weekdayMaxPreparationMinutes?: number;
  weekendMaxPreparationMinutes?: number;
  meals: MealType[];
};

/**
 * The meal plan service.
 */
export class MealPlanService {
  constructor(private readonly ctx: MealPlanServiceContext) {}

  /**
   * Create a meal plan.
   *
   * The request is idempotent: the same request returns the plan that
   * already exists instead of building a second one.
   */
  async create(userId: string, request: MealPlanRequest): Promise<MealPlan> {
    // A meal plan costs an inference, so the quota is reserved before it
    // runs and released when it fails.
    const reservation = this.ctx.guard
      ? await this.ctx.guard.reserve(userId, "MEAL_PLAN")
      : null;

    try {
      const plan = await this.build(userId, request);

      await reservation?.commit();

      return plan;
    } catch (error) {
      await reservation?.release();
      throw error;
    }
  }

  /**
   * Build the meal plan of the user.
   */
  private async build(
    userId: string,
    request: MealPlanRequest,
  ): Promise<MealPlan> {
    const target = await this.ctx.targetService.getTarget(
      userId,
      new Date(this.ctx.now()).toISOString().slice(0, 10),
    );
    if (!target) {
      throw nutritionErrors.noTarget(
        "AIVO doesn't have a nutrition target for you yet. Finish your plan first.",
      );
    }

    const restrictions = await this.readRestrictions(userId);
    const days = request.period === "WEEK" ? 7 : 1;

    const planRequest: PlanRequest = {
      period: request.period,
      meals: request.meals,
      ...(request.budgetAmount === undefined
        ? {}
        : { budgetAmount: request.budgetAmount }),
      ...(request.maxPreparationMinutes === undefined
        ? {}
        : { maxPreparationMinutes: request.maxPreparationMinutes }),
      ...(request.weekdayMaxPreparationMinutes === undefined
        ? {}
        : {
            weekdayMaxPreparationMinutes: request.weekdayMaxPreparationMinutes,
          }),
      ...(request.weekendMaxPreparationMinutes === undefined
        ? {}
        : {
            weekendMaxPreparationMinutes: request.weekendMaxPreparationMinutes,
          }),
    };

    const result = buildPlan(planRequest, {
      target: {
        calories: target.calories,
        protein: target.proteinGrams,
        carbohydrates: target.carbohydrateGrams,
        fat: target.fatGrams,
        fiber: target.fiberGrams,
      },
      allergens: restrictions.allergens,
      requiredDiet: restrictions.requiredDiet,
      days,
    });

    if (result.infeasible) {
      throw nutritionErrors.planInfeasible(
        result.conflict ?? "Some preferences conflict with each other.",
      );
    }

    const requestHash = await hashRequest(userId, request);
    const now = this.ctx.now();

    const row = await this.ctx.repository.createMealPlan({
      id: generateToken(16),
      userId,
      period: request.period,
      budgetAmount: request.budgetAmount ?? null,
      currency: "VND",
      requestHash,
      meals: result.days.flatMap((dayMeals) =>
        dayMeals.map((planned) => ({
          dayIndex: planned.dayIndex,
          mealType: planned.mealType,
          curatedMealId: planned.meal.id,
          name: planned.meal.name,
          nameEn: planned.meal.nameEn,
          nutrition: planned.nutrition,
          priceAmount: planned.meal.priceVnd,
          priceSource: "CURATED_ESTIMATE" as const,
          priceObservedAt: planned.meal.priceObservedAt,
          prepMinutes: planned.meal.prepMinutes,
          completed: false,
          completedMealId: null,
          position: 0,
        })),
      ),
      now: now.toISOString(),
    });

    return this.toMealPlan(row);
  }

  /**
   * Read a meal plan of the user.
   */
  async get(userId: string, planId: string): Promise<MealPlan> {
    const row = await this.ctx.repository.findMealPlanById(userId, planId);
    if (!row) {
      throw nutritionErrors.planNotFound();
    }
    return this.toMealPlan(row);
  }

  /**
   * The meal plans of the user, newest first.
   */
  async list(userId: string): Promise<MealPlan[]> {
    const rows = await this.ctx.repository.listMealPlans(userId);
    return Promise.all(rows.map((row) => this.toMealPlan(row)));
  }

  /**
   * Replace a planned meal.
   *
   * The replacement must satisfy the same hard constraints as the meal it
   * replaces: the user cannot swap a dish for one that breaks their budget or
   * their restrictions.
   */
  async replace(
    userId: string,
    planId: string,
    mealId: string,
    reason: MealPlanReplaceReason,
  ): Promise<MealPlan> {
    // A replacement costs an inference, so the quota is reserved before it
    // runs and released when it fails.
    const reservation = this.ctx.guard
      ? await this.ctx.guard.reserve(userId, "MEAL_REPLACEMENT")
      : null;

    try {
      const plan = await this.applyReplacement(userId, planId, mealId, reason);

      await reservation?.commit();

      return plan;
    } catch (error) {
      await reservation?.release();
      throw error;
    }
  }

  /**
   * Replace a planned meal of a plan.
   */
  private async applyReplacement(
    userId: string,
    planId: string,
    mealId: string,
    reason: MealPlanReplaceReason,
  ): Promise<MealPlan> {
    const plan = await this.get(userId, planId);
    const meals = await this.ctx.repository.listMealPlanMeals(planId);
    const planned = meals.find((meal) => meal.id === mealId);
    if (!planned) {
      throw nutritionErrors.planNotFound();
    }

    const restrictions = await this.readRestrictions(userId);
    const candidates = MEALS.filter((candidate) =>
      candidate.mealTypes.includes(planned.mealType),
    );

    const affordable = candidates.filter((candidate) => {
      if (plan.budgetAmount === null) {
        return true;
      }
      return candidate.priceVnd <= plan.budgetAmount;
    });

    const allowed = affordable.filter((candidate) => {
      const allergens = candidate.allergens.map((allergen) =>
        allergen.toLowerCase(),
      );
      const hitsAllergen = restrictions.allergens.some((allergen) =>
        allergens.some((allergen_) => allergen_.includes(allergen)),
      );
      if (hitsAllergen) {
        return false;
      }
      return restrictions.requiredDiet.every((tag) =>
        candidate.diet
          .map((entry) => entry.toLowerCase())
          .includes(tag.toLowerCase()),
      );
    });

    const replacement = pickReplacement(allowed, planned, reason);
    if (!replacement) {
      throw nutritionErrors.planInfeasible(
        "No other dish fits your budget and your dietary restrictions.",
      );
    }

    const nutrition = mealNutrition(replacement);
    await this.ctx.repository.replaceMealPlanMeal({
      id: planned.id,
      curatedMealId: replacement.id,
      name: replacement.name,
      nameEn: replacement.nameEn,
      nutrition,
      priceAmount: replacement.priceVnd,
      priceSource: "CURATED_ESTIMATE",
      priceObservedAt: replacement.priceObservedAt,
      prepMinutes: replacement.prepMinutes,
    });

    return this.get(userId, planId);
  }

  /**
   * Mark a planned meal as eaten.
   *
   * When the user ate something else, the actual meal is logged and the
   * diary shows what really happened rather than what was planned.
   */
  async complete(
    userId: string,
    planId: string,
    mealId: string,
    actualMealId: string | null,
  ): Promise<MealPlan> {
    await this.get(userId, planId);
    const meals = await this.ctx.repository.listMealPlanMeals(planId);
    const planned = meals.find((meal) => meal.id === mealId);
    if (!planned) {
      throw nutritionErrors.planNotFound();
    }

    if (actualMealId !== null) {
      const actual = await this.ctx.repository.findMealById(
        userId,
        actualMealId,
      );
      if (!actual) {
        throw nutritionErrors.mealNotFound();
      }
    }

    await this.ctx.repository.completeMealPlanMeal({
      id: planned.id,
      completed: true,
      completedMealId: actualMealId,
    });

    return this.get(userId, planId);
  }

  /**
   * The pictures of the dishes, by the id of the dish.
   *
   * The catalog is optional and the list can be empty, so the map is empty
   * in both cases: a plan without a picture is still a valid plan.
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
   * Read the restrictions of the user.
   */
  private async readRestrictions(userId: string): Promise<{
    allergens: string[];
    requiredDiet: string[];
  }> {
    const profile = await this.ctx.onboardingRepository.findProfile(userId);
    const allergens = (profile?.data.dietaryRestrictions ?? []).map((value) =>
      value.toLowerCase(),
    );

    const requiredDiet: string[] = [];
    if (profile?.data.nutritionStyle === "VEGETARIAN") {
      requiredDiet.push("vegetarian");
    }
    if (profile?.data.nutritionStyle === "VEGAN") {
      requiredDiet.push("vegan");
    }

    return { allergens, requiredDiet };
  }

  /**
   * Map a stored plan onto the public shape.
   */
  private async toMealPlan(row: {
    id: string;
    userId: string;
    period: "DAY" | "WEEK";
    budgetAmount: number | null;
    currency: Currency;
    createdAt: string;
  }): Promise<MealPlan> {
    const stored = await this.ctx.repository.listMealPlanMeals(row.id);

    /**
     * The pictures of the dishes of the plan.
     *
     * The pictures are read once for the dishes that the plan really
     * carries, so a read never loads the whole catalog. A dish without a
     * picture is simply absent from the map, so the client draws a
     * placeholder instead of a broken picture.
     */
    const images = await this.readImages(
      stored.map((meal) => meal.curatedMealId),
    );

    const days: MealPlanDay[] = [];
    const start = row.createdAt.slice(0, 10);
    for (
      let dayIndex = 0;
      dayIndex < (row.period === "WEEK" ? 7 : 1);
      dayIndex += 1
    ) {
      const dayMeals = stored
        .filter((meal) => meal.dayIndex === dayIndex)
        .map((meal): MealPlanMeal => ({
          id: meal.id,
          mealType: meal.mealType,
          dayIndex: meal.dayIndex,
          name: meal.name,
          nameEn: meal.nameEn,
          nutrition: meal.nutrition,
          price:
            meal.priceAmount === null
              ? null
              : {
                  amount: meal.priceAmount,
                  currency: row.currency,
                  source: meal.priceSource ?? "CURATED_ESTIMATE",
                  observedAt: meal.priceObservedAt ?? row.createdAt,
                },
          prepMinutes: meal.prepMinutes,
          completed: meal.completed,
          completedMealId: meal.completedMealId,
          image: images.get(meal.curatedMealId) ?? null,
        }));

      days.push({
        date: addDays(start, dayIndex),
        dayIndex,
        meals: dayMeals,
        nutrition: dayMeals.reduce<NutritionSummary>(
          (total, meal) => ({
            calories: total.calories + meal.nutrition.calories,
            protein: total.protein + meal.nutrition.protein,
            carbohydrates: total.carbohydrates + meal.nutrition.carbohydrates,
            fat: total.fat + meal.nutrition.fat,
            fiber: total.fiber + meal.nutrition.fiber,
          }),
          { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 },
        ),
        estimatedCost: dayMeals.reduce(
          (total, meal) => total + (meal.price?.amount ?? 0),
          0,
        ),
        prepMinutes: dayMeals.reduce(
          (total, meal) => total + meal.prepMinutes,
          0,
        ),
      });
    }

    return {
      id: row.id,
      userId: row.userId,
      period: row.period,
      budgetAmount: row.budgetAmount,
      currency: row.currency,
      days,
      createdAt: row.createdAt,
    };
  }
}

/** The reason a user gave for replacing a meal. */
export type MealPlanReplaceReason =
  | "TOO_EXPENSIVE"
  | "TOO_MUCH_COOKING"
  | "NOT_LIKED"
  | "INGREDIENTS_UNAVAILABLE"
  | "ATE_RECENTLY"
  | "SOMETHING_ELSE";

/**
 * Pick the replacement of a planned meal.
 *
 * The reason decides what the replacement optimises for: a meal that was too
 * expensive is replaced by a cheaper one, a meal that took too long is
 * replaced by a quicker one.
 */
function pickReplacement(
  candidates: CuratedMeal[],
  planned: {
    curatedMealId: string;
    priceAmount: number | null;
    prepMinutes: number;
  },
  reason: MealPlanReplaceReason,
): CuratedMeal | null {
  const others = candidates.filter(
    (candidate) => candidate.id !== planned.curatedMealId,
  );
  if (others.length === 0) {
    return candidates[0] ?? null;
  }

  switch (reason) {
    case "TOO_EXPENSIVE":
      return others.reduce((best, candidate) =>
        candidate.priceVnd < best.priceVnd ? candidate : best,
      );
    case "TOO_MUCH_COOKING":
      return others.reduce((best, candidate) =>
        candidate.prepMinutes < best.prepMinutes ? candidate : best,
      );
    default:
      return others.reduce((best, candidate) =>
        candidate.priceVnd + candidate.prepMinutes * 1000 <
        best.priceVnd + best.prepMinutes * 1000
          ? candidate
          : best,
      );
  }
}

/**
 * The hash of a plan request.
 *
 * The hash makes a repeated request idempotent: the same request returns the
 * plan that already exists instead of building a second one.
 */
async function hashRequest(
  userId: string,
  request: MealPlanRequest,
): Promise<string> {
  const payload = JSON.stringify({
    userId,
    period: request.period,
    meals: [...request.meals].sort(),
    budgetAmount: request.budgetAmount ?? null,
    maxPreparationMinutes: request.maxPreparationMinutes ?? null,
    weekdayMaxPreparationMinutes: request.weekdayMaxPreparationMinutes ?? null,
    weekendMaxPreparationMinutes: request.weekendMaxPreparationMinutes ?? null,
  });

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(payload),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * The curated meal of a plan, when it is still known.
 */
export function plannedCuratedMeal(curatedMealId: string): CuratedMeal | null {
  return MEAL_BY_ID.get(curatedMealId) ?? null;
}

/**
 * A date, some days later.
 *
 * The date of the day of a plan belongs to the user and not to the server, so
 * the days of a week are seven calendar days after the day the plan was
 * built for.
 */
function addDays(date: string, days: number): string {
  const parsed = Date.parse(`${date}T00:00:00Z`);

  if (Number.isNaN(parsed)) {
    return date;
  }

  return new Date(parsed + days * 86_400_000).toISOString().slice(0, 10);
}
