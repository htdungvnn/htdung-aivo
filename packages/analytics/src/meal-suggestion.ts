/**
 * The meals of the day of the schedule.
 *
 * The engine suggests one dish for every meal slot still to come, from the
 * dishes the caller hands it (the curated library, then the dishes stored
 * for every user). It never invents a dish and never invents a number: the
 * calories and the protein of a dish come with the option.
 *
 * The rule is simple and reproducible:
 *
 *   left for the day = target − eaten (never below zero)
 *   target of a slot = left × share of the slot, over the slots to come
 *   dish of a slot   = the option closest to the target of the slot,
 *                      calories first, protein second, never twice a day
 *
 * The calories the activities burn are shown next to the balance, but they
 * are not added to what is left: the target of the plan already counts the
 * activity level of the user, and adding the exercise again would count it
 * twice.
 */

/** A meal slot of the schedule. */
export type MealSlot = "BREAKFAST" | "LUNCH" | "DINNER";

/** A dish the engine may suggest. */
export type MealOption = {
  id: string;
  /** The slots the dish fits. */
  mealTypes: readonly string[];
  /** The calories of one portion, in kcal. */
  calories: number;
  /** The protein of one portion, in grams. */
  protein: number;
  /**
   * True when the dish is only a drink (a juice, a milk tea). A drink is an
   * add-on: it never fills a main meal slot on its own.
   */
  drinkOnly?: boolean;
};

/** The calories and the protein of a meal or of a part of a day. */
export type EnergyTarget = { calories: number; proteinGrams: number };

/** The share of a day each slot takes. */
export const MEAL_SLOT_SHARE: Record<MealSlot, number> = {
  BREAKFAST: 0.25,
  LUNCH: 0.35,
  DINNER: 0.4,
};

/** The number of options of the short list of a slot. */
const SHORTLIST_SIZE = 3;

/**
 * The smallest part of the target of a slot a dish must bring to count as
 * the meal of that slot: half of the calories and a quarter of the protein.
 *
 * A dish below it (a fruit, a juice) is never the meal of the slot, so a
 * breakfast is a breakfast and not a side. When no dish reaches it, the slot
 * gets no dish and the caller may write a new one.
 */
export const MEAL_SLOT_MINIMUM_SHARE = { calories: 0.5, protein: 0.25 } as const;

/** True when an option brings the minimum share of the target of a slot. */
export function meetsSlotMinimum(option: MealOption, target: EnergyTarget): boolean {
  return (
    option.calories >= target.calories * MEAL_SLOT_MINIMUM_SHARE.calories &&
    option.protein >= target.proteinGrams * MEAL_SLOT_MINIMUM_SHARE.protein
  );
}

/**
 * What is left to eat in the day.
 *
 * @returns `null` without a target: a missing target is never guessed.
 */
export function remainingEnergy(input: {
  targetCalories: number | null;
  targetProteinGrams: number | null;
  consumedCalories: number;
  consumedProteinGrams: number;
}): EnergyTarget | null {
  if (input.targetCalories === null) {
    return null;
  }

  return {
    calories: Math.max(0, Math.round(input.targetCalories - input.consumedCalories)),
    proteinGrams: Math.max(
      0,
      Math.round((input.targetProteinGrams ?? 0) - input.consumedProteinGrams),
    ),
  };
}

/**
 * The energy balance of a day: the target, what was eaten, what the
 * activities burn and what is left to eat.
 */
export function dayEnergyBalance(input: {
  targetCalories: number | null;
  consumedCalories: number;
  burnedCalories: number | null;
}): {
  targetCalories: number | null;
  consumedCalories: number;
  burnedCalories: number | null;
  remainingCalories: number | null;
} {
  return {
    targetCalories: input.targetCalories,
    consumedCalories: Math.round(input.consumedCalories),
    burnedCalories: input.burnedCalories,
    remainingCalories:
      input.targetCalories === null
        ? null
        : Math.max(0, Math.round(input.targetCalories - input.consumedCalories)),
  };
}

/**
 * The target of every slot still to come.
 *
 * The shares are normalized over the slots that are left, and the last slot
 * takes the rounding, so the targets add up to what is left exactly.
 */
export function slotTargets(
  slots: readonly MealSlot[],
  remaining: EnergyTarget,
): Partial<Record<MealSlot, EnergyTarget>> {
  const total = slots.reduce((sum, slot) => sum + MEAL_SLOT_SHARE[slot], 0);
  const targets: Partial<Record<MealSlot, EnergyTarget>> = {};

  let caloriesLeft = remaining.calories;
  let proteinLeft = remaining.proteinGrams;

  slots.forEach((slot, index) => {
    const last = index === slots.length - 1;
    const share = total > 0 ? MEAL_SLOT_SHARE[slot] / total : 0;
    const calories = last ? caloriesLeft : Math.round(remaining.calories * share);
    const proteinGrams = last ? proteinLeft : Math.round(remaining.proteinGrams * share);

    caloriesLeft -= calories;
    proteinLeft -= proteinGrams;
    targets[slot] = { calories, proteinGrams };
  });

  return targets;
}

/** How far an option is from a target: lower is closer. */
function distance(option: MealOption, target: EnergyTarget): number {
  const calories =
    Math.abs(option.calories - target.calories) / Math.max(target.calories, 1);
  const protein =
    Math.abs(option.protein - target.proteinGrams) /
    Math.max(target.proteinGrams, 1);

  return calories + protein * 0.5;
}

/** The options of a slot, the closest to the target first. */
function rankOptions(
  slot: MealSlot,
  target: EnergyTarget,
  options: readonly MealOption[],
  exclude: ReadonlySet<string>,
): MealOption[] {
  // Every slot of the schedule is a main meal: a drink never fills one, and
  // a dish below the minimum share of the slot is a side, not a meal.
  return options
    .filter(
      (option) =>
        option.mealTypes.includes(slot) &&
        !option.drinkOnly &&
        meetsSlotMinimum(option, target) &&
        !exclude.has(option.id),
    )
    .map((option) => ({ option, score: distance(option, target) }))
    .sort((left, right) =>
      left.score !== right.score
        ? left.score - right.score
        : left.option.id.localeCompare(right.option.id),
    )
    .map((entry) => entry.option);
}

/**
 * The dishes of the slots still to come.
 *
 * The slots are filled in the order they come, so a dish picked for lunch is
 * never offered again for dinner.
 */
export function planDayMeals(input: {
  slots: readonly MealSlot[];
  remaining: EnergyTarget;
  options: readonly MealOption[];
  exclude?: readonly string[];
}): {
  slot: MealSlot;
  target: EnergyTarget;
  choice: MealOption | null;
  shortlist: MealOption[];
}[] {
  const targets = slotTargets(input.slots, input.remaining);
  const used = new Set(input.exclude ?? []);

  return input.slots.map((slot) => {
    const target = targets[slot] ?? { calories: 0, proteinGrams: 0 };
    const ranked = rankOptions(slot, target, input.options, used);
    const choice = ranked[0] ?? null;

    if (choice) {
      used.add(choice.id);
    }

    return { slot, target, choice, shortlist: ranked.slice(0, SHORTLIST_SIZE) };
  });
}

/**
 * The next dish of a slot, the closest to its target among the dishes the
 * user has not seen yet.
 *
 * @returns `null` when every dish of the slot was seen: the caller may then
 * ask for a new dish and store it.
 */
export function nextMealOption(input: {
  slot: MealSlot;
  target: EnergyTarget;
  options: readonly MealOption[];
  exclude: readonly string[];
}): MealOption | null {
  return rankOptions(input.slot, input.target, input.options, new Set(input.exclude))[0] ?? null;
}

/**
 * How close a dish must be to what is left of the day to be said to "use up"
 * the remaining calories: within 15 %, above or below.
 */
export const REMAINING_CALORIES_FIT_TOLERANCE = 0.15;

/**
 * True when a dish covers what is left of the day: its calories are within
 * the tolerance of the remaining calories. A 693 kcal dish does not use up
 * 2,265 kcal, so it is not said to.
 */
export function coversRemainingCalories(
  dishCalories: number,
  remainingCalories: number,
): boolean {
  if (remainingCalories <= 0) {
    return false;
  }

  return (
    Math.abs(dishCalories - remainingCalories) <=
    remainingCalories * REMAINING_CALORIES_FIT_TOLERANCE
  );
}
