import type { MealType, NutritionSummary } from "@aivo/types";
import { MEALS, mealNutrition } from "@aivo/nutrition-content";
import type { CuratedMeal } from "@aivo/nutrition-content";

/**
 * The meal plan optimizer.
 *
 * The optimizer is a greedy constrained search over the curated meal library.
 * It is deterministic: the same request and the same candidates always
 * produce the same plan, so a plan can be regenerated without surprising the
 * user.
 *
 * The optimizer never relaxes a hard constraint to make a plan possible. When
 * the constraints cannot be satisfied, it reports which constraint is the
 * hardest one, so the user can decide what to give up.
 */

/** The request of a plan. */
export type PlanRequest = {
  period: "DAY" | "WEEK";
  meals: MealType[];
  budgetAmount?: number;
  maxPreparationMinutes?: number;
  weekdayMaxPreparationMinutes?: number;
  weekendMaxPreparationMinutes?: number;
};

/** The context the optimizer works in. */
export type PlanContext = {
  /** The nutrition target of a day. */
  target: NutritionSummary;
  /** The allergens the user must avoid, in lower case. */
  allergens: string[];
  /** The dietary tags the user asked for. */
  requiredDiet: string[];
  /** The number of days the plan covers. */
  days: number;
};

/** A meal the optimizer picked. */
export type PlannedMeal = {
  mealType: MealType;
  dayIndex: number;
  meal: CuratedMeal;
  nutrition: NutritionSummary;
};

/** The result of the optimizer. */
export type PlanResult = {
  days: PlannedMeal[][];
  /** True when no plan satisfies every hard constraint. */
  infeasible: boolean;
  /** The constraint that made the plan impossible, in user facing language. */
  conflict: string | null;
};

/**
 * The preparation limit of a day.
 *
 * A weekday and a weekend can have different limits, so the limit of a day is
 * resolved from the day index.
 */
export function preparationLimit(
  request: PlanRequest,
  dayIndex: number,
): number | null {
  const isWeekend = dayIndex % 7 >= 5;

  if (isWeekend && request.weekendMaxPreparationMinutes !== undefined) {
    return request.weekendMaxPreparationMinutes;
  }
  if (!isWeekend && request.weekdayMaxPreparationMinutes !== undefined) {
    return request.weekdayMaxPreparationMinutes;
  }
  return request.maxPreparationMinutes ?? null;
}

/**
 * The candidates that satisfy the hard constraints of a meal slot.
 */
export function candidatesFor(
  mealType: MealType,
  request: PlanRequest,
  context: PlanContext,
  maxPreparationMinutes: number | null,
): CuratedMeal[] {
  return MEALS.filter((meal) => {
    if (!meal.mealTypes.includes(mealType)) {
      return false;
    }
    if (
      maxPreparationMinutes !== null &&
      meal.prepMinutes > maxPreparationMinutes
    ) {
      return false;
    }

    const mealAllergens = meal.allergens.map((allergen) =>
      allergen.toLowerCase(),
    );
    const hitsAllergen = context.allergens.some((allergen) =>
      mealAllergens.some((mealAllergen) => mealAllergen.includes(allergen)),
    );
    if (hitsAllergen) {
      return false;
    }

    const hasRequiredDiet = context.requiredDiet.every((tag) =>
      meal.diet.map((entry) => entry.toLowerCase()).includes(tag.toLowerCase()),
    );
    return hasRequiredDiet;
  });
}

/**
 * Build a meal plan.
 *
 * The optimizer walks the days and, for every meal slot, picks the candidate
 * that fits the remaining budget and moves the day closest to the nutrition
 * target. A dish that was already used is penalised, so the plan keeps some
 * variety.
 */
export function buildPlan(
  request: PlanRequest,
  context: PlanContext,
): PlanResult {
  const days: PlannedMeal[][] = [];
  let spent = 0;
  const usage = new Map<string, number>();

  for (let dayIndex = 0; dayIndex < context.days; dayIndex += 1) {
    const limit = preparationLimit(request, dayIndex);
    const dayMeals: PlannedMeal[] = [];

    for (const mealType of request.meals) {
      const candidates = candidatesFor(mealType, request, context, limit);

      if (candidates.length === 0) {
        return {
          days: [],
          infeasible: true,
          conflict: conflictFor(request, limit),
        };
      }

      const affordable = candidates.filter((candidate) => {
        if (request.budgetAmount === undefined) {
          return true;
        }
        return spent + candidate.priceVnd <= request.budgetAmount;
      });

      if (affordable.length === 0) {
        return {
          days: [],
          infeasible: true,
          conflict:
            request.budgetAmount === undefined
              ? null
              : `Your budget of ${request.budgetAmount.toLocaleString("en-US")} VND does not cover the meals you asked for.`,
        };
      }

      const picked = pickBest(affordable, context, dayMeals, usage, spent);
      spent += picked.meal.priceVnd;
      usage.set(picked.meal.id, (usage.get(picked.meal.id) ?? 0) + 1);

      dayMeals.push({
        mealType,
        dayIndex,
        meal: picked.meal,
        nutrition: picked.nutrition,
      });
    }

    days.push(dayMeals);
  }

  return { days, infeasible: false, conflict: null };
}

/**
 * Pick the candidate that fits the plan best.
 */
function pickBest(
  candidates: CuratedMeal[],
  context: PlanContext,
  dayMeals: PlannedMeal[],
  usage: Map<string, number>,
  spent: number,
): { meal: CuratedMeal; nutrition: NutritionSummary } {
  const dayNutrition = dayMeals.reduce<NutritionSummary>(
    (total, meal) => ({
      calories: total.calories + meal.nutrition.calories,
      protein: total.protein + meal.nutrition.protein,
      carbohydrates: total.carbohydrates + meal.nutrition.carbohydrates,
      fat: total.fat + meal.nutrition.fat,
      fiber: total.fiber + meal.nutrition.fiber,
    }),
    { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 },
  );

  let best: { meal: CuratedMeal; nutrition: NutritionSummary } | null = null;
  let bestScore = -Infinity;

  for (const candidate of candidates) {
    const nutrition = mealNutrition(candidate);

    // How far the day would be from the target.
    const calorieDeviation = Math.abs(
      dayNutrition.calories + nutrition.calories - context.target.calories,
    );
    const proteinDeviation = Math.abs(
      dayNutrition.protein + nutrition.protein - context.target.protein,
    );

    // A dish that was already used is penalised, so the plan keeps variety.
    const repetition = (usage.get(candidate.id) ?? 0) * 12;

    // A dish that is far cheaper than the budget leaves room for the rest.
    const costRoom =
      spent === 0
        ? 0
        : Math.max(0, 1 - candidate.priceVnd / Math.max(1, spent)) * 5;

    const score =
      calorieDeviation * 1 + proteinDeviation * 2 - repetition + costRoom;

    if (score > bestScore) {
      bestScore = score;
      best = { meal: candidate, nutrition };
    }
  }

  // The candidate list is never empty at this point.
  return (
    best ?? { meal: candidates[0]!, nutrition: mealNutrition(candidates[0]!) }
  );
}

/**
 * The conflict that made the plan impossible.
 */
function conflictFor(request: PlanRequest, limit: number | null): string {
  if (limit !== null) {
    return `No dish fits within ${limit} minutes of preparation for every meal you asked for.`;
  }
  if (request.budgetAmount !== undefined) {
    return `Your budget of ${request.budgetAmount.toLocaleString("en-US")} VND does not cover the meals you asked for.`;
  }
  return "No dish fits the dietary restrictions you asked for.";
}
