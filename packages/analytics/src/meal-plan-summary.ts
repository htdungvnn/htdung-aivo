/**
 * The summary of a meal plan.
 *
 * The weekly plan screen answers three questions before it shows a single
 * dish: how much energy is already scheduled, how much protein is still
 * missing and what the week costs against its budget.
 *
 * The engine computes the three answers from the plan and the target of the
 * user. It is pure: it reads no clock, no database and no network, so the
 * Web app and the Mobile app show the same numbers for the same plan.
 *
 * A number that could not be calculated is `null` rather than `0`: a plan
 * with no target has no percentage, and a zero would read as "nothing
 * scheduled".
 */

import type { MealPlan, NutritionTarget } from "@aivo/types";

/**
 * The share of the target a plan has reached.
 *
 * The value is a fraction between 0 and 1, not a percentage, so the caller
 * formats it for its own locale.
 */
export type PlanProgress = {
  /** The value reached, as a fraction of the target. */
  ratio: number;
  /** The value that is still missing. */
  remaining: number;
  /** The target the value was measured against. */
  target: number;
};

/**
 * The summary of the plan of a week.
 */
export type MealPlanSummary = {
  /**
   * The energy the plan schedules, against the target of the day.
   *
   * It is `null` when the user has no target: without a target there is
   * nothing to measure the plan against.
   */
  energy: PlanProgress | null;
  /** The protein the plan schedules, against the target of the day. */
  protein: PlanProgress | null;
  /** The cost of the plan of the week, against the budget of the period. */
  cost: PlanProgress | null;
  /** The calories the plan schedules for the day that is open. */
  dayCalories: number;
  /** The protein the plan schedules for the day that is open. */
  dayProtein: number;
  /** The cost of the plan of the day that is open. */
  dayCost: number;
  /** The number of dishes of the day that is open. */
  dayMeals: number;
  /** The number of dishes of the day that are already eaten. */
  dayEaten: number;
  /** The number of days of the plan. */
  days: number;
};

/**
 * The progress of a value against a target.
 *
 * The function returns `null` when there is no target or when the target is
 * not a positive number: a percentage of nothing is not a number.
 *
 * @param value The value the plan reached.
 * @param target The target the value is measured against.
 */
function progressOf(value: number, target: number | null): PlanProgress | null {
  if (target === null || !Number.isFinite(target) || target <= 0) {
    return null;
  }

  const reached = Number.isFinite(value) && value > 0 ? value : 0;

  return {
    ratio: Math.min(reached / target, 1),
    remaining: Math.max(target - reached, 0),
    target,
  };
}

/**
 * The summary of a meal plan.
 *
 * The summary of the day is taken from the day of the plan that is open, so
 * the cards of the screen describe the day the user is living. The plan of a
 * week carries seven days, and the first one is the day the plan was built
 * for.
 *
 * @param plan The plan of the user, or `null` when there is none.
 * @param target The target of the day of the user, or `null` when there is
 * none.
 */
export function mealPlanSummary(
  plan: MealPlan | null,
  target: NutritionTarget | null,
): MealPlanSummary {
  const days = plan?.days ?? [];
  const day = days[0] ?? null;

  /**
   * The energy and the protein of the whole plan.
   *
   * The target is a daily target, so the plan of a week is measured against
   * seven times it: a week that schedules seven days of protein fills the
   * target of the week.
   */
  const daysOfPlan = plan?.period === "WEEK" ? days.length || 1 : 1;

  const scheduledCalories = days.reduce(
    (total, entry) => total + entry.nutrition.calories,
    0,
  );
  const scheduledProtein = days.reduce(
    (total, entry) => total + entry.nutrition.protein,
    0,
  );
  const totalCost = days.reduce(
    (total, entry) => total + entry.estimatedCost,
    0,
  );

  return {
    energy: progressOf(
      scheduledCalories,
      target === null ? null : target.calories * daysOfPlan,
    ),
    protein: progressOf(
      scheduledProtein,
      target === null ? null : target.proteinGrams * daysOfPlan,
    ),
    cost: progressOf(totalCost, plan?.budgetAmount ?? null),
    dayCalories: day?.nutrition.calories ?? 0,
    dayProtein: day?.nutrition.protein ?? 0,
    dayCost: day?.estimatedCost ?? 0,
    dayMeals: day?.meals.length ?? 0,
    dayEaten: day?.meals.filter((meal) => meal.completed).length ?? 0,
    days: days.length,
  };
}
