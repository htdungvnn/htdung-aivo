/**
 * The nutrition analytics.
 *
 * The nutrition analytics read the meals of the diary. The adherence of the
 * calories is measured against the days that carry nutrition data and never
 * against the days of the period: a user who logged nothing did not eat
 * nothing.
 */

import type { ChartSeries, MetricConfidence } from "@aivo/types";

import { calculateDataCompleteness } from "./trends";

/** The nutrition of one day. */
export type DailyNutritionInput = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  calories: number;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
};

/** The inputs of the nutrition analytics. */
export type NutritionAnalyticsInput = {
  /** The days that carry nutrition data. */
  days: DailyNutritionInput[];
  /** The daily calorie target. */
  targetCalories: number | null;
  /** The daily protein target, in grams. */
  targetProteinGrams: number | null;
  /** The number of days of the period. */
  expectedDays: number;
};

/** The result of the nutrition analytics. */
export type NutritionAnalyticsResult = {
  averageCalories: number | null;
  targetCalories: number | null;
  averageProteinGrams: number | null;
  targetProteinGrams: number | null;
  averageCarbohydrateGrams: number | null;
  averageFatGrams: number | null;
  calorieAdherence: number | null;
  proteinAdherence: number | null;
  trackedDays: number;
  expectedDays: number;
  caloriesSeries: ChartSeries;
  proteinSeries: ChartSeries;
  macroSeries: ChartSeries[];
  confidence: MetricConfidence;
};

/**
 * The share of the calories a day may differ from the target.
 *
 * A day does not have to hit the target exactly: a five percent band is
 * wide enough to forgive the rounding of the data and the small differences
 * of the day to day intake.
 */
export const CALORIE_ADHERENCE_TOLERANCE = 0.05;

/**
 * The share of the tracked days that stayed inside the calorie band.
 *
 * @returns `null` when there is no tracked day, or when there is no target:
 * an adherence without a target is not a number.
 */
export function calculateAdherence(
  values: number[],
  target: number | null,
  tolerance = 0,
): number | null {
  if (target === null || target <= 0 || values.length === 0) {
    return null;
  }

  const minimum = target * (1 - tolerance);
  const maximum = target * (1 + tolerance);

  const within = values.filter(
    (value) => value >= minimum && value <= maximum,
  ).length;

  return within / values.length;
}

/**
 * The share of the tracked days that reached the protein target.
 */
export function calculateTargetAdherence(
  values: number[],
  target: number | null,
): number | null {
  if (target === null || target <= 0 || values.length === 0) {
    return null;
  }

  const reached = values.filter((value) => value >= target).length;

  return reached / values.length;
}

/**
 * The difference between the consumed calories and the target.
 */
export function calculateCalorieBalance(
  consumedCalories: number | null,
  targetCalories: number | null,
): number | null {
  if (consumedCalories === null || targetCalories === null) {
    return null;
  }

  return consumedCalories - targetCalories;
}

/**
 * Calculate the nutrition analytics of a period.
 */
export function calculateNutritionAnalytics(
  input: NutritionAnalyticsInput,
): NutritionAnalyticsResult {
  const days = [...input.days].sort((left, right) =>
    left.date.localeCompare(right.date),
  );

  const calories = days.map((day) => day.calories);
  const proteins = days.map((day) => day.proteinGrams);

  const averageCalories = mean(calories);
  const averageProteinGrams = mean(proteins);
  const averageCarbohydrateGrams = mean(
    days.map((day) => day.carbohydrateGrams),
  );
  const averageFatGrams = mean(days.map((day) => day.fatGrams));

  const calorieAdherence = calculateAdherence(
    calories,
    input.targetCalories,
    CALORIE_ADHERENCE_TOLERANCE,
  );
  const proteinAdherence = calculateTargetAdherence(
    proteins,
    input.targetProteinGrams,
  );

  const caloriesSeries: ChartSeries = {
    id: "nutrition.calories",
    labelKey: "engineCopy.series.nutrition.calories",
    unit: "kcal",
    points: days.map((day) => ({
      timestamp: day.date,
      value: day.calories,
    })),
  };

  const proteinSeries: ChartSeries = {
    id: "nutrition.protein",
    labelKey: "engineCopy.series.nutrition.protein",
    unit: "g",
    points: days.map((day) => ({
      timestamp: day.date,
      value: day.proteinGrams,
    })),
  };

  const macroSeries: ChartSeries[] = [
    {
      id: "nutrition.protein",
      labelKey: "engineCopy.series.nutrition.protein",
      unit: "g",
      points: days.map((day) => ({
        timestamp: day.date,
        value: day.proteinGrams,
      })),
    },
    {
      id: "nutrition.carbohydrates",
      labelKey: "engineCopy.series.nutrition.carbohydrates",
      unit: "g",
      points: days.map((day) => ({
        timestamp: day.date,
        value: day.carbohydrateGrams,
      })),
    },
    {
      id: "nutrition.fat",
      labelKey: "engineCopy.series.nutrition.fat",
      unit: "g",
      points: days.map((day) => ({
        timestamp: day.date,
        value: day.fatGrams,
      })),
    },
  ];

  const completeness = calculateDataCompleteness(
    days.length,
    input.expectedDays,
  );

  return {
    averageCalories,
    targetCalories: input.targetCalories,
    averageProteinGrams,
    targetProteinGrams: input.targetProteinGrams,
    averageCarbohydrateGrams,
    averageFatGrams,
    calorieAdherence,
    proteinAdherence,
    trackedDays: days.length,
    expectedDays: input.expectedDays,
    caloriesSeries,
    proteinSeries,
    macroSeries,
    confidence: confidenceForNutrition(days.length, completeness),
  };
}

/**
 * The average of a series.
 *
 * @returns `null` for an empty series.
 */
export function mean(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  const total = values.reduce((sum, value) => sum + value, 0);

  return total / values.length;
}

/**
 * The confidence of a nutrition analysis.
 *
 * The confidence depends on the number of tracked days: a single logged day
 * is not a nutrition trend.
 */
export function confidenceForNutrition(
  trackedDays: number,
  completeness: number,
): MetricConfidence {
  if (trackedDays >= 7 && completeness >= 0.7) {
    return "high";
  }

  if (trackedDays >= 3) {
    return "medium";
  }

  return "low";
}
