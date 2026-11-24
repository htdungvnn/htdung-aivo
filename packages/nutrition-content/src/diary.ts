import { DEFAULT_LOCALE, type Locale } from "@aivo/i18n";
import type { FoodOption, Meal, NutritionSummary, RecentFood } from "@aivo/types";
import { sumNutrition, scaleToGrams } from "./calculate";

/**
 * The diary helpers of the nutrition feature.
 *
 * The helpers below turn the meals of the server into the values the two
 * clients show: the day a meal belongs to, the totals of a day and the name
 * of a food. They never invent a nutrition value: the totals are the sum of
 * the nutrition the server already sent, and the names come from the library.
 */

/** The number of milliseconds of a day. */
const DAY_MS = 86_400_000;

/** One day of the diary. */
export type HistoryDay = {
  /** The day, as `YYYY-MM-DD`. */
  date: string;
  /** The meals of the day, newest first. */
  meals: Meal[];
  /** The nutrition of the day. */
  totals: NutritionSummary;
};

/**
 * The day of a moment, as the API groups it.
 *
 * The API reads the diary in UTC: a meal belongs to the day its timestamp
 * carries in UTC, and the ranges of `GET /nutrition/history` use the same
 * boundary. The clients group the meals with the same rule, so a meal never
 * lands in a day the server did not return it for.
 */
export function utcDayKey(moment: Date): string {
  return moment.toISOString().slice(0, 10);
}

/**
 * The day a meal belongs to.
 */
export function mealDayKey(meal: Pick<Meal, "consumedAt">): string {
  const parsed = new Date(meal.consumedAt);

  if (Number.isNaN(parsed.getTime())) {
    return meal.consumedAt.slice(0, 10);
  }

  return utcDayKey(parsed);
}

/**
 * A day a number of days away from another day.
 *
 * The days are calendar dates without a time, so they are read as UTC to keep
 * the arithmetic of the days exact.
 */
export function shiftDayKey(dayKey: string, days: number): string {
  const parsed = Date.parse(`${dayKey}T00:00:00Z`);

  if (Number.isNaN(parsed)) {
    return dayKey;
  }

  return utcDayKey(new Date(parsed + days * DAY_MS));
}

/**
 * A range of days that ends on a day.
 *
 * The range is inclusive: a range of seven days covers the last day and the
 * six days before it.
 */
export function dayRangeOf(
  spanDays: number,
  endDayKey: string,
): { from: string; to: string } {
  return { from: shiftDayKey(endDayKey, -(spanDays - 1)), to: endDayKey };
}

/**
 * The name of a food, in the language of the reader.
 *
 * The curated library carries a Vietnamese name and an English one. The
 * Vietnamese name is the original, so it is the name of the food; the English
 * name is used when the reader reads in English.
 */
export function foodDisplayName(
  food: { name: string; nameEn: string | null },
  locale: Locale = DEFAULT_LOCALE,
): string {
  if (locale === "en" && food.nameEn) {
    return food.nameEn;
  }

  return food.name;
}

/**
 * The portion a user typed, and the grams it means.
 *
 * The raw text is kept next to the number, so a user can clear the field and
 * write another portion without the field snapping back under the cursor.
 */
export type Portion = {
  /** The text of the field. */
  text: string;
  /** The grams the text means. */
  grams: number;
};

/**
 * Read the text of a portion field.
 *
 * The field only accepts digits. An empty or invalid text keeps the previous
 * portion, so a half-typed number never changes the meal on its own.
 */
export function parsePortion(text: string, previous: number): Portion {
  const digits = text.replace(/\D/g, "");

  if (digits.length === 0) {
    return { text: "", grams: previous };
  }

  const parsed = Number.parseInt(digits, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { text: digits, grams: previous };
  }

  return { text: digits, grams: parsed };
}

/**
 * A food the user picked for a meal, with the portion it was picked in.
 */
export type PickedFood = {
  /** The food of the curated library. */
  food: FoodOption;
  /** The grams of the portion. */
  grams: number;
  /** The raw text of the portion field. */
  text: string;
};

/**
 * Add a food to the meal the user writes by hand.
 *
 * A food is picked once: a second pick of the same food changes nothing, so
 * the meal never carries the same dish twice by accident.
 */
export function pickFood(
  picked: readonly PickedFood[],
  food: FoodOption,
): PickedFood[] {
  if (picked.some((entry) => entry.food.id === food.id)) {
    return [...picked];
  }

  return [
    ...picked,
    {
      food,
      grams: food.typicalServingGrams,
      text: String(food.typicalServingGrams),
    },
  ];
}

/**
 * Change the portion of a picked food.
 */
export function changePickedPortion(
  picked: readonly PickedFood[],
  foodId: string,
  text: string,
): PickedFood[] {
  return picked.map((entry) => {
    if (entry.food.id !== foodId) {
      return entry;
    }

    const portion = parsePortion(text, entry.grams);

    return { ...entry, grams: portion.grams, text: portion.text };
  });
}

/**
 * The nutrition of a meal the user writes by hand.
 *
 * The preview uses the same arithmetic the server uses to build the meal, so
 * the two never disagree. The diary itself always takes the number the server
 * sent.
 */
export function pickedNutrition(
  picked: readonly {
    food: { nutritionPer100g: NutritionSummary };
    grams: number;
  }[],
): NutritionSummary {
  return sumNutrition(
    picked.map((entry) => scaleToGrams(entry.food.nutritionPer100g, entry.grams)),
  );
}

/**
 * The foods of a meal, as one line of text.
 */
export function mealDisplayName(
  meal: Pick<Meal, "foods">,
  locale: Locale = DEFAULT_LOCALE,
): string {
  return meal.foods.map((food) => foodDisplayName(food, locale)).join(", ");
}

/**
 * The foods of a meal, as the diary accepts them when it updates a meal.
 *
 * The mapping is shared, so both clients send the same body when the user
 * moves a meal to another slot of the day.
 */
export function mealFoodInputs(
  meal: Pick<Meal, "foods">,
): {
  foodId?: string;
  name: string;
  amount: { value: number; unit: "GRAM" };
  grams: number;
}[] {
  return meal.foods.map((food) => ({
    name: food.name,
    amount: { value: food.grams, unit: "GRAM" as const },
    grams: food.grams,
  }));
}

/**
 * A food the user ate recently, as the diary accepts it.
 *
 * The one-tap log of a recent food sends the id of the curated food when
 * there is one, so the diary takes the nutrition of the food from the
 * library of the server and never from the client.
 */
export function recentFoodInput(food: RecentFood): {
  foodId?: string;
  name: string;
  amount: { value: number; unit: "GRAM" };
  grams: number;
} {
  return {
    ...(food.foodId ? { foodId: food.foodId } : {}),
    name: food.name,
    amount: { value: food.grams, unit: "GRAM" as const },
    grams: food.grams,
  };
}

/**
 * The meals of a range, grouped by day.
 *
 * The days come back newest first, because a history is read from the most
 * recent day upwards.
 */
export function historyDays(meals: readonly Meal[]): HistoryDay[] {
  const groups = new Map<string, Meal[]>();

  for (const meal of meals) {
    const key = mealDayKey(meal);
    const bucket = groups.get(key);

    if (bucket) {
      bucket.push(meal);
    } else {
      groups.set(key, [meal]);
    }
  }

  return [...groups.entries()]
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([date, dayMeals]) => ({
      date,
      meals: dayMeals,
      totals: sumNutrition(dayMeals.map((meal) => meal.nutrition)),
    }));
}
