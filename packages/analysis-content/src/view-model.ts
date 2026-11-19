import type {
  AnalysisOverview,
  BodyAnalysis,
  MovementAnalysis,
  NutritionAnalysis,
  RecoveryAnalysis,
  WorkoutAnalysis,
} from "@aivo/types";
import {
  formatNumber,
  formatWeight,
  formatWeightChange,
  t,
  type Locale,
  type TranslationKey,
} from "@aivo/i18n";

import { confidenceKey, recoveryKey } from "./keys";

/**
 * The view model of the analysis.
 *
 * The helpers below turn the overview of the server into the strings the
 * screens show. They never calculate a metric: a value that the server could
 * not produce stays `null` and is rendered as missing.
 *
 * Every number is formatted with the locale of the visitor, so the decimal
 * separator and the thousands separator are the ones the reader expects.
 */

/** A metric of the analysis, ready to be shown. */
export type DisplayMetric = {
  /** The label of the metric. */
  label: TranslationKey;
  /** The value of the metric, or `null` when it could not be calculated. */
  value: string | null;
  /**
   * True when the value is a key of the dictionary instead of a number.
   *
   * A state the server owns, like the recovery state, is written in the
   * language of the visitor, so the screen translates it.
   */
  isTranslationKey?: boolean;
};

/**
 * The weight of the user, with its unit.
 */
export function weightMetric(
  locale: Locale,
  weightKg: number | null,
): string | null {
  if (weightKg === null) {
    return null;
  }

  return `${formatWeight(locale, weightKg)} kg`;
}

/**
 * The change of the weight over the period.
 *
 * The sign is written out, so a loss is not confused with a gain.
 */
export function weightChangeMetric(
  locale: Locale,
  changeKg: number | null,
): string | null {
  if (changeKg === null) {
    return null;
  }

  return `${formatWeightChange(locale, changeKg)} kg`;
}

/**
 * The body mass index.
 */
export function bmiMetric(locale: Locale, bmi: number | null): string | null {
  if (bmi === null) {
    return null;
  }

  return formatWeight(locale, bmi);
}

/**
 * A share, written as a percentage.
 */
export function shareMetric(
  locale: Locale,
  share: number | null,
): string | null {
  if (share === null) {
    return null;
  }

  return `${formatNumber(locale, Math.round(share * 100))}%`;
}

/**
 * The progress of the goal, written as a percentage.
 */
export function progressMetric(
  locale: Locale,
  progress: number | null,
): string | null {
  if (progress === null) {
    return null;
  }

  return `${formatNumber(locale, Math.round(progress * 100))}%`;
}

/**
 * The completeness of the data of the period.
 */
export function completenessMetric(
  locale: Locale,
  trackedDays: number,
  expectedDays: number,
): string {
  return `${formatNumber(locale, trackedDays)}/${formatNumber(
    locale,
    expectedDays,
  )}`;
}

/**
 * The metrics of the body.
 */
export function bodyMetrics(
  locale: Locale,
  body: BodyAnalysis,
): DisplayMetric[] {
  return [
    {
      label: "analysis.metric.weight",
      value: weightMetric(locale, body.currentWeightKg),
    },
    {
      label: "analysis.metric.weightChange",
      value: weightChangeMetric(locale, body.weightChangeKg),
    },
    { label: "analysis.metric.bmi", value: bmiMetric(locale, body.bmi) },
    {
      label: "analysis.metric.movingAverage",
      value: weightMetric(locale, body.weightMovingAverageKg),
    },
  ];
}

/**
 * The metrics of the nutrition.
 */
export function nutritionMetrics(
  locale: Locale,
  nutrition: NutritionAnalysis,
): DisplayMetric[] {
  return [
    {
      label: "analysis.metric.averageCalories",
      value:
        nutrition.averageCalories === null
          ? null
          : `${formatNumber(locale, Math.round(nutrition.averageCalories))} kcal`,
    },
    {
      label: "analysis.metric.calorieAdherence",
      value: shareMetric(locale, nutrition.calorieAdherence),
    },
    {
      label: "analysis.metric.proteinAdherence",
      value: shareMetric(locale, nutrition.proteinAdherence),
    },
    {
      label: "analysis.metric.completeness",
      value: completenessMetric(
        locale,
        nutrition.trackedDays,
        nutrition.expectedDays,
      ),
    },
  ];
}

/**
 * The metrics of the workout.
 */
export function workoutMetrics(
  locale: Locale,
  workout: WorkoutAnalysis,
): DisplayMetric[] {
  return [
    {
      label: "analysis.metric.sessions",
      value: formatNumber(locale, workout.completedSessions),
    },
    {
      label: "analysis.metric.completion",
      value: shareMetric(locale, workout.completionRate),
    },
    {
      label: "analysis.metric.duration",
      value: t(locale, "analysis.metric.minutesValue", {
        minutes: formatNumber(locale, Math.round(workout.durationMinutes)),
      }),
    },
    {
      label: "analysis.metric.trainingLoad",
      value: formatNumber(locale, Math.round(workout.sessionLoad)),
    },
  ];
}

/**
 * The metrics of the movement.
 */
export function movementMetrics(
  locale: Locale,
  movement: MovementAnalysis,
): DisplayMetric[] {
  return [
    {
      label: "analysis.metric.quality",
      value:
        movement.quality === null
          ? null
          : formatNumber(locale, Math.round(movement.quality)),
    },
    {
      label: "analysis.metric.validRepRate",
      value: shareMetric(locale, movement.validRepRate),
    },
    {
      label: "analysis.metric.sessions",
      value: formatNumber(locale, movement.detectedReps),
    },
    {
      label: "analysis.metric.confidence",
      value: confidenceKey(movement.confidence),
      isTranslationKey: true,
    },
  ];
}

/**
 * The metrics of the recovery.
 */
export function recoveryMetrics(
  locale: Locale,
  recovery: RecoveryAnalysis,
): DisplayMetric[] {
  return [
    {
      label: "analysis.metric.recoveryState",
      value: recoveryKey(recovery.state),
      isTranslationKey: true,
    },
    {
      label: "analysis.metric.confidence",
      value: confidenceKey(recovery.confidence),
      isTranslationKey: true,
    },
    {
      label: "analysis.metric.duration",
      value: formatNumber(locale, recovery.muscles.length),
    },
    {
      label: "analysis.metric.completeness",
      value: formatNumber(locale, recovery.timeline.length),
    },
  ];
}

/**
 * The metrics of a dimension of the overview.
 *
 * The overview carries every dimension, so a screen of a single dimension
 * reads the same numbers as the overview does.
 */
export function dimensionMetrics(
  locale: Locale,
  overview: AnalysisOverview,
  dimension: "body" | "nutrition" | "workout" | "movement" | "recovery",
): DisplayMetric[] {
  switch (dimension) {
    case "body":
      return bodyMetrics(locale, overview.body);
    case "nutrition":
      return nutritionMetrics(locale, overview.nutrition);
    case "workout":
      return workoutMetrics(locale, overview.workout);
    case "movement":
      return movementMetrics(locale, overview.movement);
    case "recovery":
      return recoveryMetrics(locale, overview.recovery);
  }
}
