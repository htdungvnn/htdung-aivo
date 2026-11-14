import type { AnalysisOverview } from "@aivo/types";

import { confidenceKey, recoveryKey } from "./keys";

/**
 * The view model of the analysis screen.
 *
 * The helpers below turn the overview of the server into the strings the
 * screen shows. They never calculate a metric: a value that the server could
 * not produce stays `null` and is rendered as missing.
 */

/** A metric of the analysis, ready to be shown. */
export type DisplayMetric = {
  /** The label of the metric. */
  label: string;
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
export function weightMetric(weightKg: number | null): string | null {
  if (weightKg === null) {
    return null;
  }

  return `${weightKg} kg`;
}

/**
 * The change of the weight over the period.
 *
 * The sign is written out, so a loss is not confused with a gain.
 */
export function weightChangeMetric(changeKg: number | null): string | null {
  if (changeKg === null) {
    return null;
  }

  return `${changeKg > 0 ? "+" : ""}${changeKg.toFixed(1)} kg`;
}

/**
 * The body mass index.
 */
export function bmiMetric(bmi: number | null): string | null {
  if (bmi === null) {
    return null;
  }

  return bmi.toFixed(1);
}

/**
 * A share, written as a percentage.
 */
export function shareMetric(share: number | null): string | null {
  if (share === null) {
    return null;
  }

  return `${Math.round(share * 100)}%`;
}

/**
 * The progress of the goal, written as a percentage.
 */
export function progressMetric(progress: number | null): string | null {
  if (progress === null) {
    return null;
  }

  return `${Math.round(progress * 100)}%`;
}

/**
 * The completeness of the data of the period.
 */
export function completenessMetric(
  trackedDays: number,
  expectedDays: number,
): string {
  return `${trackedDays}/${expectedDays}`;
}

/**
 * The metrics of the body of the overview.
 */
export function bodyMetrics(overview: AnalysisOverview): DisplayMetric[] {
  const { body } = overview;

  return [
    { label: "analysis.metric.weight", value: weightMetric(body.currentWeightKg) },
    {
      label: "analysis.metric.weightChange",
      value: weightChangeMetric(body.weightChangeKg),
    },
    { label: "analysis.metric.bmi", value: bmiMetric(body.bmi) },
    {
      label: "analysis.metric.movingAverage",
      value: weightMetric(body.weightMovingAverageKg),
    },
  ];
}

/**
 * The metrics of the nutrition of the overview.
 */
export function nutritionMetrics(
  overview: AnalysisOverview,
): DisplayMetric[] {
  const { nutrition } = overview;

  return [
    {
      label: "analysis.metric.averageCalories",
      value:
        nutrition.averageCalories === null
          ? null
          : `${Math.round(nutrition.averageCalories)} kcal`,
    },
    {
      label: "analysis.metric.calorieAdherence",
      value: shareMetric(nutrition.calorieAdherence),
    },
    {
      label: "analysis.metric.proteinAdherence",
      value: shareMetric(nutrition.proteinAdherence),
    },
    {
      label: "analysis.metric.completeness",
      value: completenessMetric(
        nutrition.trackedDays,
        nutrition.expectedDays,
      ),
    },
  ];
}

/**
 * The metrics of the workout of the overview.
 */
export function workoutMetrics(overview: AnalysisOverview): DisplayMetric[] {
  const { workout } = overview;

  return [
    {
      label: "analysis.metric.sessions",
      value: `${workout.completedSessions}`,
    },
    {
      label: "analysis.metric.completion",
      value: shareMetric(workout.completionRate),
    },
    {
      label: "analysis.metric.duration",
      value: `${Math.round(workout.durationMinutes)} min`,
    },
    {
      label: "analysis.metric.trainingLoad",
      value: `${Math.round(workout.sessionLoad)}`,
    },
  ];
}

/**
 * The metrics of the movement of the overview.
 */
export function movementMetrics(overview: AnalysisOverview): DisplayMetric[] {
  const { movement } = overview;

  return [
    {
      label: "analysis.metric.quality",
      value:
        movement.quality === null ? null : `${Math.round(movement.quality)}`,
    },
    {
      label: "analysis.metric.validRepRate",
      value: shareMetric(movement.validRepRate),
    },
    {
      label: "analysis.metric.sessions",
      value: `${movement.detectedReps}`,
    },
    {
      label: "analysis.metric.confidence",
      value: confidenceKey(movement.confidence),
      isTranslationKey: true,
    },
  ];
}

/**
 * The metrics of the recovery of the overview.
 */
export function recoveryMetrics(overview: AnalysisOverview): DisplayMetric[] {
  const { recovery } = overview;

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
    { label: "analysis.metric.duration", value: `${recovery.muscles.length}` },
    {
      label: "analysis.metric.completeness",
      value: `${recovery.timeline.length}`,
    },
  ];
}
