/**
 * The foods the user ate recently.
 *
 * The manual entry of a meal starts with an empty search field, and the user
 * has to type the name of the dish before the library answers. The dish the
 * user ate yesterday is the dish they will type today, so the screen offers
 * it in one tap.
 *
 * The engine reads the meals of the user and returns the foods they ate, the
 * most recent first and without a duplicate. It is pure and reads no clock
 * of its own: the caller passes the meals it already has.
 */

import type { Meal, RecentFood } from "@aivo/types";

/**
 * One food the user ate recently.
 */
export type { RecentFood };

/**
 * The number of recent foods the screen shows.
 *
 * A short list is a shortcut; a long list is a menu to study.
 */
export const RECENT_FOODS_LIMIT = 6;

/**
 * The foods the user ate recently.
 *
 * The meals are read from the most recent to the oldest, so the food of the
 * last meal comes first. A food that appears in two meals appears once, with
 * the portion of the most recent meal.
 *
 * @param meals The meals of the user, in any order.
 * @param limit The number of foods to return.
 */
export function recentFoods(
  meals: readonly Meal[],
  limit = RECENT_FOODS_LIMIT,
): RecentFood[] {
  const sorted = [...meals].sort((left, right) =>
    right.consumedAt.localeCompare(left.consumedAt),
  );

  const seen = new Set<string>();
  const foods: RecentFood[] = [];

  for (const meal of sorted) {
    for (const food of meal.foods) {
      /**
       * The key of a food.
       *
       * A food of the curated library carries a name that is written the
       * same way every time, so the name identifies it. Two foods with the
       * same name are the same food for the user.
       */
      const key = food.name.trim().toLowerCase();

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);

      foods.push({
        foodId: food.source === "AIVO_CURATED" ? food.id : null,
        name: food.name,
        nameEn: food.nameEn,
        grams: food.grams,
        mealType: meal.type,
        consumedAt: meal.consumedAt,
      });

      if (foods.length >= limit) {
        return foods;
      }
    }
  }

  return foods;
}
