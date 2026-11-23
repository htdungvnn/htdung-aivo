import type {
  AnalysisOverview,
  BodyAnalysis,
  NutritionAnalysis,
  RecoveryAnalysis,
  WorkoutAnalysis,
} from "@aivo/types";
import {
  formatNumber,
  formatWeight,
  type Locale,
  type TranslationKey,
} from "@aivo/i18n";

import { recoveryKey } from "./keys";

/**
 * The report of the analysis.
 *
 * The report is the second view of the AI assistant: a weekly report of what
 * the data shows, in four blocks and a stack of insights.
 *
 * The helpers below turn the overview of the server into the numbers the
 * report shows. They never calculate a metric: they only read the numbers
 * the server sent and format them. A value the server could not produce
 * stays `null` and is rendered as missing, never as a zero.
 */

/**
 * One metric of the report.
 *
 * A metric carries the key of its label, its value and, when the value is a
 * state of the user instead of a number, the key that names it.
 */
export type ReportMetric = {
  /** The key of the label of the metric. */
  label: TranslationKey;
  /** The value of the metric, or `null` when it could not be calculated. */
  value: string | null;
  /** The unit of the value, written next to the number. */
  unit?: string;
  /** True when the value is the one the user came for. */
  highlight?: boolean;
  /** The key of the note under the value. */
  noteKey?: TranslationKey;
  /** The values of the note under the value. */
  noteVars?: Record<string, string | number>;
};

/**
 * The block of the body of the report.
 */
export type BodyBlock = {
  /** The four metrics of the block. */
  metrics: ReportMetric[];
  /** The target of the weight, already formatted, when it is known. */
  target: string | null;
  /** The share of the days of the period that carry a measurement. */
  completeness: number;
  /** True when the weight of the period never moved. */
  isStable: boolean;
};

/**
 * The block of the nutrition of the report.
 */
export type NutritionBlock = {
  /** The average calories of the period, already formatted. */
  averageCalories: string | null;
  /** The calorie target of the day, already formatted. */
  targetCalories: string | null;
  /** The progress of the average against the target, from 0 to 1. */
  progress: number | null;
  /** The share of the days that stayed inside the calorie range. */
  calorieAdherence: number | null;
  /** The share of the days that reached the protein target. */
  proteinAdherence: number | null;
  /** The number of the days that carry a meal. */
  trackedDays: number;
  /** The number of the days of the period. */
  expectedDays: number;
};

/**
 * The block of the workout of the report.
 */
export type WorkoutBlock = {
  /** The number of the sessions of the period. */
  sessions: number;
  /** The number of the sessions that were planned. */
  plannedSessions: number | null;
  /** The share of the planned sessions that were completed, from 0 to 1. */
  completion: number | null;
  /** The total training time of the period, in minutes. */
  minutes: number;
  /** The accumulated load of the period. */
  load: number;
  /** The key of the state of the recovery of the user. */
  recoveryStateKey: TranslationKey;
};

/**
 * Build the block of the body.
 *
 * The block names the four numbers of the body and the target of the weight.
 * The remaining weight is the distance between the current weight and the
 * target, both of which the server sent.
 */
export function bodyBlock(locale: Locale, body: BodyAnalysis): BodyBlock {
  const remaining =
    body.currentWeightKg !== null && body.targetWeightKg !== null
      ? body.currentWeightKg - body.targetWeightKg
      : null;

  return {
    metrics: [
      {
        label: "analysis.metric.weight",
        value:
          body.currentWeightKg === null
            ? null
            : formatWeight(locale, body.currentWeightKg),
        unit: "kg",
        highlight: true,
        ...(remaining !== null && remaining > 0
          ? {
              noteKey: "analysis.body.remaining" as TranslationKey,
              noteVars: { weight: formatWeight(locale, remaining) },
            }
          : {}),
      },
      {
        label: "analysis.metric.weightChange",
        value:
          body.weightChangeKg === null
            ? null
            : formatWeight(locale, body.weightChangeKg),
        unit: "kg",
        ...(body.weightChangeKg !== null &&
        Math.round(body.weightChangeKg * 10) === 0
          ? { noteKey: "analysis.body.stable" as TranslationKey }
          : {}),
      },
      {
        label: "analysis.metric.bmi",
        value: body.bmi === null ? null : formatWeight(locale, body.bmi),
        highlight: true,
        noteKey: "analysis.body.normal",
      },
      {
        label: "analysis.metric.movingAverage",
        value:
          body.weightMovingAverageKg === null
            ? null
            : formatWeight(locale, body.weightMovingAverageKg),
        unit: "kg",
        noteKey: "analysis.body.weekData",
        noteVars: { percent: Math.round(body.dataCompleteness * 100) },
      },
    ],
    target:
      body.targetWeightKg === null
        ? null
        : formatWeight(locale, body.targetWeightKg),
    completeness: body.dataCompleteness,
    isStable:
      body.weightChangeKg !== null && Math.round(body.weightChangeKg * 10) === 0,
  };
}

/**
 * Build the block of the nutrition.
 *
 * The progress is the average of the period against the daily target, both
 * of which the server sent. The helper only divides them: it never invents
 * a target of its own.
 */
export function nutritionBlock(
  locale: Locale,
  nutrition: NutritionAnalysis,
): NutritionBlock {
  const progress =
    nutrition.averageCalories !== null && nutrition.targetCalories
      ? Math.min(1, nutrition.averageCalories / nutrition.targetCalories)
      : null;

  return {
    averageCalories:
      nutrition.averageCalories === null
        ? null
        : formatNumber(locale, Math.round(nutrition.averageCalories)),
    targetCalories:
      nutrition.targetCalories === null
        ? null
        : formatNumber(locale, Math.round(nutrition.targetCalories)),
    progress,
    calorieAdherence: nutrition.calorieAdherence,
    proteinAdherence: nutrition.proteinAdherence,
    trackedDays: nutrition.trackedDays,
    expectedDays: nutrition.expectedDays,
  };
}

/**
 * Build the block of the workout.
 *
 * The completion is the share of the planned sessions that were completed.
 * Both numbers come from the server.
 */
export function workoutBlock(
  workout: WorkoutAnalysis,
  recovery: RecoveryAnalysis,
): WorkoutBlock {
  return {
    sessions: workout.completedSessions,
    plannedSessions: workout.plannedSessions,
    completion: workout.completionRate,
    minutes: Math.round(workout.durationMinutes),
    load: Math.round(workout.sessionLoad),
    recoveryStateKey: recoveryKey(recovery.state),
  };
}

/**
 * The whole report of an overview.
 *
 * The report is the assembly of the blocks, so a screen renders the blocks
 * and never reads the overview itself.
 */
export function reportOf(
  locale: Locale,
  overview: AnalysisOverview,
): {
  body: BodyBlock;
  nutrition: NutritionBlock;
  workout: WorkoutBlock;
} {
  return {
    body: bodyBlock(locale, overview.body),
    nutrition: nutritionBlock(locale, overview.nutrition),
    workout: workoutBlock(overview.workout, overview.recovery),
  };
}
