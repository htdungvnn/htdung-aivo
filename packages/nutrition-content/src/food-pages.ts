import type { NutritionSummary } from "@aivo/types";

import { normalizeFoodText, scaleToGrams } from "./calculate";
import { FOODS, type CuratedFood } from "./foods";

/**
 * The public pages of the food library.
 *
 * Each food of the curated library gets one public page that answers the
 * question a visitor types into a search engine: how many calories a dish
 * has. The page states the nutrition of a typical serving and of 100 grams,
 * computed from the library, so the public page and the app always agree.
 */
export type FoodPage = {
  /** The address of the page, built from the Vietnamese name. */
  slug: string;
  food: CuratedFood;
  /** The weight of the serving the page describes, in grams. */
  servingGrams: number;
  /** The nutrition of that serving. */
  serving: NutritionSummary;
  /** The nutrition of 100 grams. */
  per100g: NutritionSummary;
};

/**
 * The address of the page of a food.
 *
 * The address is the Vietnamese name without its diacritics, because that is
 * what a visitor types ("pho bo calo"). `normalizeFoodText` removes the
 * combining marks, but "đ" is a letter of its own, so it is written as "d".
 */
export function foodSlug(food: Pick<CuratedFood, "name">): string {
  return normalizeFoodText(food.name)
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function pageOf(food: CuratedFood): FoodPage {
  return {
    slug: foodSlug(food),
    food,
    servingGrams: food.typicalServingGrams,
    serving: scaleToGrams(food.per100g, food.typicalServingGrams),
    per100g: scaleToGrams(food.per100g, 100),
  };
}

/** Every public page of the food library, in the order of the library. */
export const FOOD_PAGES: readonly FoodPage[] = FOODS.map(pageOf);

const PAGE_BY_SLUG: ReadonlyMap<string, FoodPage> = new Map(
  FOOD_PAGES.map((page) => [page.slug, page]),
);

/**
 * The page at an address, or `null` when no food of the library has it.
 */
export function findFoodPage(slug: string): FoodPage | null {
  return PAGE_BY_SLUG.get(slug) ?? null;
}

/**
 * Other pages of the same category, for the links at the end of a page.
 */
export function relatedFoodPages(page: FoodPage, limit: number): FoodPage[] {
  return FOOD_PAGES.filter(
    (candidate) =>
      candidate.slug !== page.slug &&
      candidate.food.category === page.food.category,
  ).slice(0, limit);
}
