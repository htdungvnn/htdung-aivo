import type { MealType } from "@aivo/types";

import type { CuratedFood } from "./foods";

/**
 * A recipe in the AIVO curated library.
 *
 * The nutrition of a recipe is never written down: it is the sum of the
 * nutrition of its ingredients, so a recipe can never drift away from the
 * food data it is built on.
 *
 * The price is an estimate of what the meal costs in Vietnam, not a merchant
 * price. The preparation time is the total time the cook needs.
 */
export type CuratedMeal = {
  id: string;
  /** The Vietnamese name. This is what the user sees. */
  name: string;
  /** The English name. */
  nameEn: string;
  /** The meal slots the dish fits. */
  mealTypes: MealType[];
  /** The ingredients, with the weight that is used for one portion. */
  ingredients: { food: CuratedFood; grams: number }[];
  /** The estimated price of one portion, in VND. */
  priceVnd: number;
  /** The day the price estimate was observed. */
  priceObservedAt: string;
  /** The total preparation time, in minutes. */
  prepMinutes: number;
  /** The dietary tags of the dish. */
  diet: CuratedFood["diet"];
  /** The allergens the dish contains. */
  allergens: string[];
  /** The short steps of the recipe. */
  steps: string[];
};
