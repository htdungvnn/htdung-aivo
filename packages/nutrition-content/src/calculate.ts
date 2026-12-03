import type {
  NutritionSummary,
  PortionAmount,
  PortionUnit,
  PriceObservation,
  PriceSource,
} from "@aivo/types";

import { DEFAULT_LOCALE, type Locale } from "@aivo/i18n";

import type { CuratedFood } from "./foods";
import type { CuratedMeal } from "./types";

/**
 * The nutrition arithmetic of AIVO.
 *
 * Every number the user sees about a food comes from these pure functions, so
 * the API, the Web app and the Mobile app always agree on what "180 g of
 * cơm trắng" means. Nothing here makes a decision: the functions only compute.
 */

/** A nutrition summary without any value. */
export const EMPTY_NUTRITION: NutritionSummary = {
  calories: 0,
  protein: 0,
  carbohydrates: 0,
  fat: 0,
  fiber: 0,
};

/**
 * Round a number to a fixed number of decimals.
 *
 * Floating point arithmetic produces values such as `12.340000000000001`, so
 * every number that is shown to the user is rounded.
 */
export function round(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Scale a per-100-gram nutrition to a portion.
 *
 * Calories are whole numbers because a fraction of a calorie is meaningless to
 * a person; the macronutrients keep one decimal because that is the precision
 * the food composition tables are given in.
 */
export function scaleToGrams(
  per100g: NutritionSummary,
  grams: number,
): NutritionSummary {
  const factor = grams / 100;

  return {
    calories: Math.round(per100g.calories * factor),
    protein: round(per100g.protein * factor, 1),
    carbohydrates: round(per100g.carbohydrates * factor, 1),
    fat: round(per100g.fat * factor, 1),
    fiber: round(per100g.fiber * factor, 1),
  };
}

/**
 * Add up the nutrition of several foods.
 */
export function sumNutrition(items: NutritionSummary[]): NutritionSummary {
  return items.reduce<NutritionSummary>(
    (total, item) => ({
      calories: total.calories + item.calories,
      protein: round(total.protein + item.protein, 1),
      carbohydrates: round(total.carbohydrates + item.carbohydrates, 1),
      fat: round(total.fat + item.fat, 1),
      fiber: round(total.fiber + item.fiber, 1),
    }),
    { ...EMPTY_NUTRITION },
  );
}

/**
 * Subtract the consumed nutrition from the target.
 *
 * A remaining value below zero is clamped to zero: the user cannot eat a
 * negative amount of protein, and showing a negative remainder would invite
 * them to chase an impossible number.
 */
export function remainingNutrition(
  target: NutritionSummary,
  consumed: NutritionSummary,
): NutritionSummary {
  return {
    calories: Math.max(0, target.calories - consumed.calories),
    protein: round(Math.max(0, target.protein - consumed.protein), 1),
    carbohydrates: round(
      Math.max(0, target.carbohydrates - consumed.carbohydrates),
      1,
    ),
    fat: round(Math.max(0, target.fat - consumed.fat), 1),
    fiber: round(Math.max(0, target.fiber - consumed.fiber), 1),
  };
}

/**
 * The weight of a portion, in grams.
 *
 * Only `GRAM` and `PIECE` can be resolved without knowing the food. A food
 * counted in pieces must declare how heavy one piece is; otherwise the
 * conversion would be a guess, and AIVO never guesses a weight silently.
 */
export function portionToGrams(
  food: CuratedFood,
  portion: PortionAmount,
): number {
  switch (portion.unit) {
    case "GRAM":
      return portion.value;
    case "PIECE": {
      if (food.pieceGrams === undefined) {
        throw new Error(
          `The weight of one piece of "${food.name}" is unknown, so a portion in pieces cannot be converted.`,
        );
      }
      return round(portion.value * food.pieceGrams, 1);
    }
    case "BOWL":
    case "PLATE":
    case "CUP":
      return food.typicalServingGrams;
  }
}

/**
 * The portion of a food that matches a weight, in grams.
 */
export function gramsToPortion(
  food: CuratedFood,
  grams: number,
): PortionAmount {
  if (food.pieceGrams !== undefined && grams === food.pieceGrams) {
    return { value: 1, unit: "PIECE" };
  }
  return { value: round(grams, 1), unit: "GRAM" };
}

/**
 * The nutrition of a curated meal.
 *
 * The nutrition of a meal is the sum of the nutrition of its ingredients, so a
 * recipe never carries its own hand-written totals that could drift away from
 * the ingredients.
 */
export function mealNutrition(
  meal: Pick<CuratedMeal, "ingredients">,
): NutritionSummary {
  return sumNutrition(
    meal.ingredients.map((ingredient) => {
      const food = ingredient.food;
      return scaleToGrams(food.per100g, ingredient.grams);
    }),
  );
}

/**
 * The price that is in force for a food.
 *
 * The rule is simple: the latest observation wins, and the price of the
 * package is the fallback. The seed migration inserts one observation per
 * food, so the table is never empty and the price of the package is the
 * value *behind* the observation, not a competing source.
 *
 * The function is pure, so the API only reads the rows and never decides
 * which one wins.
 *
 * @param food The food the price is asked for.
 * @param observations The observations of the food, in any order.
 * @returns The price, its source and the day it was observed, or `null` when
 * neither the observations nor the food carry a price.
 */
export function effectivePrice(
  food: Pick<CuratedFood, "id" | "priceVnd" | "priceObservedAt">,
  observations: readonly PriceObservation[],
): { priceVnd: number; source: PriceSource; observedAt: string } | null {
  const latest = observations
    .filter((observation) => observation.foodId === food.id)
    .reduce<PriceObservation | null>((newest, observation) => {
      if (!newest) {
        return observation;
      }

      return observation.observedAt > newest.observedAt ? observation : newest;
    }, null);

  if (latest) {
    return {
      priceVnd: latest.priceVnd,
      source: latest.source,
      observedAt: latest.observedAt,
    };
  }

  if (food.priceVnd === undefined) {
    return null;
  }

  return {
    priceVnd: food.priceVnd,
    source: "CURATED_ESTIMATE",
    observedAt: food.priceObservedAt ?? "",
  };
}

/**
 * Remove the diacritics of a Vietnamese name so that "Phở bò" and "pho bo"
 * match each other.
 */
export function normalizeFoodText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * The normalized names of a curated food, remembered per food.
 *
 * The normalization of a name is pure, and the curated library is fixed, so
 * each name is normalized once and read again on every later search: the
 * food search and the scan resolution run on every keystroke and on every
 * photo, and re-normalizing the whole library each time would repeat the
 * same Unicode work for the same names.
 */
const normalizedNamesOfFoods = new WeakMap<
  CuratedFood,
  { local: string; english: string }
>();

/**
 * The normalized local and English name of a curated food.
 */
export function foodSearchNames(food: CuratedFood): {
  local: string;
  english: string;
} {
  let names = normalizedNamesOfFoods.get(food);

  if (!names) {
    names = {
      local: normalizeFoodText(food.name),
      english: normalizeFoodText(food.nameEn),
    };
    normalizedNamesOfFoods.set(food, names);
  }

  return names;
}

/**
 * Find the foods whose name matches a piece of text.
 *
 * The Vietnamese name is matched first, because that is the name the model
 * returns for a local dish. The English name is matched as well so that a
 * model that answers in English still resolves to the same food.
 */
export function foodsMatching(
  text: string,
  foods: CuratedFood[],
): CuratedFood[] {
  const needle = normalizeFoodText(text);
  if (needle.length === 0) {
    return [];
  }

  return foods.filter((food) => {
    const { local, english } = foodSearchNames(food);
    return (
      local.includes(needle) ||
      english.includes(needle) ||
      needle.includes(local)
    );
  });
}

/**
 * The unit a portion is expressed in, as a plain string.
 *
 * The clients need the unit name to build the label, but they must not build
 * it from a hardcoded list of their own.
 *
 * The unit names are localized. A gram is "g" in both languages, but a bowl
 * is "bát" in Vietnamese and "bowl" in English.
 */
export function portionUnitLabel(
  unit: PortionUnit,
  locale: Locale = DEFAULT_LOCALE,
): string {
  switch (unit) {
    case "GRAM":
      return "g";
    case "PIECE":
      return locale === "en" ? "piece" : "miếng";
    case "BOWL":
      return locale === "en" ? "bowl" : "bát";
    case "PLATE":
      return locale === "en" ? "plate" : "đĩa";
    case "CUP":
      return locale === "en" ? "cup" : "ly";
  }
}
