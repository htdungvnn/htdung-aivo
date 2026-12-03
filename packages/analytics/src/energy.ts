/**
 * The energy engine of AIVO.
 *
 * The engine owns every formula of the energy of a person: the basal
 * metabolic rate, the total daily energy expenditure, the nutrition target
 * of a goal and the recalibration of that target from the weight trend.
 *
 * Everything here is a pure function. The engine never reads the database,
 * never calls the network and never reads the clock, so the same inputs
 * always produce the same numbers. The API gathers the inputs and calls
 * these functions; the clients only render what the API returns.
 */

import type { ActivityLevel, Goal } from "@aivo/types";

import { addDays, countDays } from "./period";

/**
 * The physiological inputs of the energy model.
 *
 * Every input is nullable: a user who did not give the height has no basal
 * metabolic rate, and the engine says so instead of guessing one.
 */
export type EnergyProfile = {
  /** The weight of the user, in kilograms. */
  weightKg: number | null;
  /** The height of the user, in centimeters. */
  heightCm: number | null;
  /** The age of the user, in years. */
  age: number | null;
  /** The physiological profile of the user. */
  physiologicalProfile: "FEMALE" | "MALE" | null;
  /** How active a normal day of the user is. */
  activityLevel: ActivityLevel | null;
};

/**
 * The activity multiplier of the Mifflin-St Jeor energy model.
 *
 * The multipliers are the standard ones of the model: they express how much
 * of the daily baseline energy a person spends on movement.
 */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHTLY_ACTIVE: 1.375,
  ACTIVE: 1.55,
  VERY_ACTIVE: 1.725,
};

/**
 * The energy adjustment applied for the goal.
 *
 * The adjustment is a share of the maintenance energy, so a goal is a
 * direction and not an absolute number: a heavier person cuts more in
 * absolute terms than a lighter one.
 */
export const GOAL_CALORIE_ADJUSTMENTS: Record<Goal, number> = {
  LOSE_FAT: -0.15,
  BUILD_MUSCLE: 0.1,
  IMPROVE_FITNESS: 0,
  MAINTAIN_HEALTH: 0,
  BUILD_HEALTHIER_HABITS: 0,
};

/**
 * The protein target in grams per kilogram of body weight.
 *
 * The protein is a quantity of the body, not a share of the diet: it stays
 * the same when the calories move, and it moves when the weight moves.
 */
export const GOAL_PROTEIN_PER_KG: Record<Goal, number> = {
  LOSE_FAT: 1.6,
  BUILD_MUSCLE: 2,
  IMPROVE_FITNESS: 1.6,
  MAINTAIN_HEALTH: 1.2,
  BUILD_HEALTHIER_HABITS: 1.4,
};

/**
 * The share of the calories the fat carries.
 */
export const FAT_SHARE_OF_CALORIES = 0.25;

/**
 * The energy of one kilogram of body fat, in kilocalories.
 *
 * The number is an approximation of a population, like every other constant
 * of the engine, and the clients present the recalibration as an estimate.
 */
export const ENERGY_PER_KILOGRAM_KG = 7700;

/**
 * The number of days the recalibration needs before it moves a target.
 *
 * The trend of the weight needs a week: below that, the weight is water.
 */
export const RECALIBRATION_MINIMUM_DAYS = 7;

/**
 * The change of the weight the recalibration needs before it moves a target.
 *
 * Below three hundred grams the weight is water, and the engine must never
 * move a target because the user weighed less after dinner.
 */
export const RECALIBRATION_MINIMUM_CHANGE_KG = 0.3;

/**
 * The gap of adaptation the recalibration reacts to, in kilograms a week.
 */
export const RECALIBRATION_ADAPTATION_TOLERANCE_KG = 0.15;

/**
 * The share the recalibration moves a target by.
 *
 * A target that jumps to the right value in one day breaks the trend the
 * user is watching. A target that moves by five percent a week reads as the
 * app following the body.
 */
export const RECALIBRATION_STEP = 0.05;

/**
 * The nutrition target of a goal.
 */
export type EnergyNutritionTarget = {
  /** The calories of the day. */
  calories: number;
  /** The protein of the day, in grams. */
  proteinGrams: number;
  /** The fat of the day, in grams. */
  fatGrams: number;
  /** The carbohydrate of the day, in grams. */
  carbohydrateGrams: number;
};

/**
 * The outcome of a recalibration.
 */
export type RecalibrationResult = EnergyNutritionTarget & {
  /**
   * The share the target moved by.
   *
   * It is `0` when the target was kept, and it is signed: a positive number
   * is a raise and a negative one is a lowering.
   */
  adjustment: number;
  /** Why the target moved, or why it did not. */
  reason: "NONE" | "RAISED" | "LOWERED";
};

/**
 * Round a number to the nearest integer.
 */
function round(value: number): number {
  return Math.round(value);
}

/**
 * The basal metabolic rate of a person, in kilocalories.
 *
 * The formula is the Mifflin-St Jeor one, the most widely used formula of
 * the estimation of the energy of a person.
 *
 * @returns The rate, or `null` when an input of the model is missing. A
 * missing input is never replaced by a default: a guess would be presented
 * to the user as a number.
 */
export function basalMetabolicRate(profile: EnergyProfile): number | null {
  const { weightKg, heightCm, age, physiologicalProfile } = profile;

  if (
    weightKg === null ||
    heightCm === null ||
    age === null ||
    physiologicalProfile === null
  ) {
    return null;
  }

  if (weightKg <= 0 || heightCm <= 0 || age <= 0) {
    return null;
  }

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;

  const basal = physiologicalProfile === "MALE" ? base + 5 : base - 161;

  return Math.round(basal);
}

/**
 * The total daily energy expenditure of a person, in kilocalories.
 *
 * The expenditure is the basal rate multiplied by the activity factor of the
 * user.
 *
 * @returns The expenditure, or `null` when the basal rate cannot be
 * calculated.
 */
export function totalDailyEnergyExpenditure(
  profile: EnergyProfile,
): number | null {
  const basal = basalMetabolicRate(profile);

  if (basal === null) {
    return null;
  }

  const activityLevel = profile.activityLevel ?? "SEDENTARY";

  return Math.round(basal * ACTIVITY_FACTORS[activityLevel]);
}

/**
 * The nutrition target of a goal, in kilocalories and in grams.
 *
 * The target is the maintenance energy adjusted for the goal. The macros
 * follow the calories: the protein is anchored to the weight of the body,
 * the fat is a share of the calories and the carbohydrate takes the rest.
 *
 * @param calorieFloor The lowest number of calories the policy allows. It is
 * `null` when the caller does not know the floor, and the engine then
 * applies no floor.
 * @returns The target, or `null` when an input of the model is missing.
 */
export function nutritionTarget(
  profile: EnergyProfile,
  goal: Goal,
  calorieFloor: number | null = null,
): EnergyNutritionTarget | null {
  const maintenance = totalDailyEnergyExpenditure(profile);

  if (maintenance === null) {
    return null;
  }

  const adjusted = Math.round(
    maintenance * (1 + GOAL_CALORIE_ADJUSTMENTS[goal]),
  );

  const calories =
    calorieFloor === null ? adjusted : Math.max(calorieFloor, adjusted);

  return macrosOf(calories, profile.weightKg ?? 0, goal);
}

/**
 * The macros of a number of calories.
 *
 * The split is a pure function of the calories and the weight, so the
 * onboarding and the recalibration can never disagree about it.
 */
function macrosOf(
  calories: number,
  weightKg: number,
  goal: Goal,
): EnergyNutritionTarget {
  const proteinGrams = round(weightKg * GOAL_PROTEIN_PER_KG[goal]);

  const fatGrams = round((calories * FAT_SHARE_OF_CALORIES) / 9);

  const carbohydrateGrams = Math.max(
    0,
    round((calories - proteinGrams * 4 - fatGrams * 9) / 4),
  );

  return { calories, proteinGrams, fatGrams, carbohydrateGrams };
}

/**
 * The inputs of a recalibration.
 */
export type RecalibrationInput = {
  /** The calories of the target that was in force. */
  targetCalories: number;
  /** The maintenance energy of the user, in kilocalories. */
  tdeeCalories: number;
  /**
   * The change of the weight of the last week, in kilograms.
   *
   * It is `null` when the user has not enough history for a trend.
   */
  weightChangePerWeekKg: number | null;
  /** The weight of the user, in kilograms. */
  weightKg: number;
  /** The goal of the user. */
  goal: Goal;
  /**
   * The lowest number of calories the policy allows.
   *
   * It is `null` when the caller does not know the floor. The engine then
   * applies no floor, so the recalibration works before and after the
   * safety work lands.
   */
  calorieFloor: number | null;
};

/**
 * The expected change of the weight of a week, in kilograms.
 *
 * The expectation is **signed**: it is negative when the target is below
 * the maintenance, which is the case of `LOSE_FAT`, and positive when the
 * target is above it. The sign decides the direction of the adjustment, so
 * it is not a detail of the notation.
 *
 * @returns The expectation, or `null` when an input is missing.
 */
export function expectedWeightChangePerWeek(
  targetCalories: number,
  tdeeCalories: number,
): number | null {
  if (
    !Number.isFinite(targetCalories) ||
    !Number.isFinite(tdeeCalories) ||
    tdeeCalories <= 0
  ) {
    return null;
  }

  return ((targetCalories - tdeeCalories) * 7) / ENERGY_PER_KILOGRAM_KG;
}

/**
 * Recalibrate a nutrition target from the weight trend of the user.
 *
 * The recalibration is the reason a user stays: the target follows the body
 * instead of staying at the number the onboarding wrote.
 *
 * The engine moves the **calories** only, by five percent, and the macros
 * are recomputed from the new calories, so they keep their ratio and their
 * anchor to the weight of the body.
 *
 * The engine never moves a target for two reasons:
 *
 * - the user has less than seven days of measurements, or the weight moved
 *   less than three hundred grams: the weight is water, and the target is
 *   kept;
 * - the adaptation is inside the tolerance: the user is losing exactly as
 *   planned, and the target is kept.
 *
 * @returns The recalibrated target, or `null` when the recalibration cannot
 * be computed. The `null` never means "no target": it means "the target
 * stays what it was".
 */
export function recalibrateTarget(
  input: RecalibrationInput,
): RecalibrationResult | null {
  const {
    targetCalories,
    tdeeCalories,
    weightChangePerWeekKg,
    weightKg,
    goal,
    calorieFloor,
  } = input;

  if (
    !Number.isFinite(targetCalories) ||
    targetCalories <= 0 ||
    !Number.isFinite(weightKg) ||
    weightKg <= 0
  ) {
    return null;
  }

  const expected = expectedWeightChangePerWeek(targetCalories, tdeeCalories);

  if (expected === null || weightChangePerWeekKg === null) {
    return null;
  }

  if (Math.abs(weightChangePerWeekKg) < RECALIBRATION_MINIMUM_CHANGE_KG) {
    // The weight moved less than three hundred grams: the weight is water.
    return null;
  }

  const adaptation = weightChangePerWeekKg - expected;

  if (Math.abs(adaptation) <= RECALIBRATION_ADAPTATION_TOLERANCE_KG) {
    // The user is losing exactly as planned.
    return null;
  }

  const raised = adaptation < 0;

  const adjusted = raised
    ? targetCalories * (1 + RECALIBRATION_STEP)
    : targetCalories * (1 - RECALIBRATION_STEP);

  const calories =
    calorieFloor === null
      ? Math.round(adjusted)
      : Math.max(calorieFloor, Math.round(adjusted));

  return {
    ...macrosOf(calories, weightKg, goal),
    adjustment: raised ? RECALIBRATION_STEP : -RECALIBRATION_STEP,
    reason: raised ? "RAISED" : "LOWERED",
  };
}

/**
 * The weight of a user, on a day.
 */
export type WeightSample = {
  /** The local day of the measurement, as `YYYY-MM-DD`. */
  date: string;
  /** The weight, in kilograms. */
  weightKg: number;
};

/**
 * The change of the weight of a week, in kilograms.
 *
 * The change is **signed**: it is negative when the user lost and positive
 * when the user gained. It is the number the recalibration compares with
 * the expectation of the target.
 *
 * The function reads the last measurement of every day, so a user who weighs
 * themselves twice a day is counted once. The reference is the measurement
 * closest to a week before the latest one, and the change is normalized by
 * the real span between the two measurements: a user who weighs themselves
 * once a fortnight still gets a change expressed per week, not a change of
 * two weeks labeled as one.
 *
 * @param samples The measurements of the user, in any order.
 * @returns The change of the week, or `null` when the user does not have a
 * measurement at least a week old.
 */
export function weightChangePerWeek(
  samples: WeightSample[],
): number | null {
  if (samples.length === 0) {
    return null;
  }

  const byDay = new Map<string, number>();

  for (const sample of samples) {
    const existing = byDay.get(sample.date);

    if (existing === undefined || sample.weightKg >= existing) {
      byDay.set(sample.date, sample.weightKg);
    }
  }

  const days = [...byDay.entries()]
    .map(([date, weightKg]) => ({ date, weightKg }))
    .sort((left, right) => left.date.localeCompare(right.date));

  const latest = days[days.length - 1];

  if (!latest) {
    return null;
  }

  const cutoff = addDays(latest.date, -RECALIBRATION_MINIMUM_DAYS);

  let reference: WeightSample | undefined;

  for (const day of days) {
    if (day.date <= cutoff) {
      reference = day;
    } else {
      break;
    }
  }

  if (!reference) {
    return null;
  }

  const spanDays = countDays(reference.date, latest.date) - 1;

  if (spanDays <= 0) {
    return null;
  }

  return Number(
    ((latest.weightKg - reference.weightKg) * (7 / spanDays)).toFixed(3),
  );
}
