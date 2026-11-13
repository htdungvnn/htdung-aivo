import type {
  NutritionSource,
  NutritionSummary,
  PortionAmount,
} from "@aivo/types";
import {
  FOODS,
  foodsMatching,
  normalizeFoodText,
  scaleToGrams,
} from "@aivo/nutrition-content";
import type { CuratedFood } from "@aivo/nutrition-content";

/**
 * The resolution of an identified food into structured nutrition data.
 *
 * The vision model only says what it saw; it never says how many calories the
 * food contains. The nutrition values are resolved here, from the curated
 * library, and the provenance of every value is recorded.
 */

/** A food whose nutrition could be resolved. */
export type ResolvedFood = {
  /** The curated food, when the name matched the library. */
  food: CuratedFood | null;
  /** The name to show to the user. */
  name: string;
  /** The English name, when the curated food is known. */
  nameEn: string | null;
  /** The Vietnamese local name of the food. */
  localName: string;
  /** The portion the model estimated. */
  amount: PortionAmount;
  /** The weight of the portion, in grams. */
  grams: number;
  /** The nutrition of the portion. */
  nutrition: NutritionSummary;
  /** Where the nutrition values come from. */
  source: NutritionSource;
};

/**
 * The nutrition of a portion that could not be resolved to a curated food.
 *
 * An unresolved food carries no invented nutrition: the values are zero and
 * the source says the estimate was not resolved, so the user knows that the
 * entry is incomplete rather than being shown a fabricated number.
 */
const EMPTY_NUTRITION: NutritionSummary = {
  calories: 0,
  protein: 0,
  carbohydrates: 0,
  fat: 0,
  fiber: 0,
};

/**
 * Resolve the food the model identified.
 *
 * The Vietnamese name is matched first, because that is the name the model
 * returns for a local dish and because it is the name the curated library
 * uses.
 */
export function resolveCandidate(candidate: {
  name: string;
  localName: string | null;
  estimatedAmount: PortionAmount;
}): ResolvedFood {
  const names = [candidate.localName, candidate.name].filter(
    (value): value is string => value !== null && value.trim().length > 0,
  );

  for (const name of names) {
    const matches = foodsMatching(name, FOODS);
    const exact = matches.find(
      (food) => normalizeFoodText(food.name) === normalizeFoodText(name),
    );
    const food = exact ?? matches[0];
    if (food) {
      return buildResolved(food, candidate.estimatedAmount);
    }
  }

  // Nothing matched. The grams are still recorded so that the user can see
  // what was estimated, but no nutrition value is invented.
  const grams =
    candidate.estimatedAmount.unit === "GRAM"
      ? candidate.estimatedAmount.value
      : 0;

  return {
    food: null,
    name: candidate.localName ?? candidate.name,
    nameEn: null,
    localName: candidate.localName ?? candidate.name,
    amount: candidate.estimatedAmount,
    grams,
    nutrition: { ...EMPTY_NUTRITION },
    source: "AI_ESTIMATED",
  };
}

/**
 * Build the resolved food of a curated food and a portion.
 */
function buildResolved(food: CuratedFood, amount: PortionAmount): ResolvedFood {
  const grams = resolveGrams(food, amount);
  const nutrition = scaleToGrams(food.per100g, grams);

  return {
    food,
    name: food.name,
    nameEn: food.nameEn,
    localName: food.name,
    amount,
    grams,
    nutrition,
    source: "AIVO_CURATED",
  };
}

/**
 * The weight of a portion of a curated food, in grams.
 *
 * A portion in pieces is only converted when the food declares how heavy one
 * piece is; otherwise the typical serving is used, because the alternative
 * would be to invent a weight.
 */
function resolveGrams(food: CuratedFood, amount: PortionAmount): number {
  if (amount.unit === "GRAM") {
    return amount.value;
  }
  if (amount.unit === "PIECE" && food.pieceGrams !== undefined) {
    return amount.value * food.pieceGrams;
  }
  return food.typicalServingGrams;
}

/**
 * Find the curated foods that match a search term.
 *
 * The search is used by the manual entry flow, so the user can always correct
 * a failed AI recognition.
 */
export function searchFoods(query: string, limit = 20): CuratedFood[] {
  const needle = normalizeFoodText(query);
  if (needle.length === 0) {
    return [];
  }

  const starts: CuratedFood[] = [];
  const contains: CuratedFood[] = [];

  for (const food of FOODS) {
    const local = normalizeFoodText(food.name);
    const english = normalizeFoodText(food.nameEn);

    if (local.startsWith(needle) || english.startsWith(needle)) {
      starts.push(food);
    } else if (local.includes(needle) || english.includes(needle)) {
      contains.push(food);
    }
  }

  return [...starts, ...contains].slice(0, limit);
}
