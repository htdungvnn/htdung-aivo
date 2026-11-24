/**
 * The state of the meal plan of the day.
 *
 * The user learns that they have a plan from a screen he has to open, and
 * from there he cannot tell whether he already ate what the plan proposed.
 * The Home of the nutrition feature answers that in one line: how many
 * dishes the day proposes and how many of them are already eaten.
 *
 * The engine reads the plan and the meals of the day and returns the two
 * numbers and the state of the day. It is pure and reads no clock of its
 * own, so both clients show the same line.
 */

import type {
  Meal,
  MealPlan,
  MealPlanDay,
  MealPlanDaySummary,
} from "@aivo/types";

/**
 * The state of the meal plan of the day.
 */
export type { MealPlanDaySummary };

/**
 * The day of a plan that matches a date.
 *
 * A plan of a week carries seven days, and every day of it belongs to a date.
 * The service fills that date when it reads the plan, so the day of today is
 * found by its date.
 *
 * A plan that was built before the dates existed falls back to the day of
 * the plan that starts on the day it was built for: the index of the day is
 * the number of days between the day the plan was built for and the date.
 *
 * @param plan The plan of the user.
 * @param date The day of the plan, as `YYYY-MM-DD`.
 */
export function dayOfPlan(
  plan: MealPlan,
  date: string,
): MealPlanDay | null {
  const exact = plan.days.find((day) => day.date === date);

  if (exact) {
    return exact;
  }

  /**
   * The day of the plan that starts on the day the plan was built for.
   *
   * The service fills the date of the days of a plan of a week when it reads
   * it. A plan that was built before the date existed falls back to its
   * first day, which is the day the plan was built for.
   */
  const start = plan.days.at(0);

  if (!start) {
    return null;
  }

  const offset = daysBetween(start.date || plan.createdAt.slice(0, 10), date);

  if (offset === null || offset < 0) {
    return null;
  }

  return plan.days.find((day) => day.dayIndex === offset) ?? null;
}

/**
 * The number of days between two dates.
 *
 * The dates are read as calendar days, so the answer never depends on the
 * time zone of the machine that runs the engine.
 */
function daysBetween(from: string, to: string): number | null {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return null;
  }

  return Math.round((end - start) / 86_400_000);
}

/**
 * The state of the meal plan of the day.
 *
 * @param plan The plan of the user, or `null` when there is none.
 * @param date The day of the plan, as `YYYY-MM-DD`.
 * @param meals The meals the user logged that day.
 */
export function mealPlanDayState(
  plan: MealPlan | null,
  date: string,
  meals: readonly Meal[],
): MealPlanDaySummary {
  if (!plan) {
    return { total: 0, eaten: 0, isEmpty: true, isComplete: false };
  }

  const day = dayOfPlan(plan, date);

  if (!day) {
    return { total: 0, eaten: 0, isEmpty: true, isComplete: false };
  }

  const total = day.meals.length;

  /**
   * The dishes the user ate.
   *
   * A planned dish is eaten when the user marked it as eaten, or when the
   * diary of the day holds a meal of the same slot: the user ate what the
   * plan proposed, even when nobody marked it.
   */
  const eatenSlots = new Set(meals.map((meal) => meal.type));

  const eaten = day.meals.filter(
    (planned) => planned.completed || eatenSlots.has(planned.mealType),
  ).length;

  return {
    total,
    eaten,
    isEmpty: total === 0,
    isComplete: total > 0 && eaten >= total,
  };
}
