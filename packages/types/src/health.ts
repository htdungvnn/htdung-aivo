/**
 * The contracts of the materialized health state of AIVO.
 *
 * The snapshot is the conclusion of the deterministic engine at a moment: it
 * is what the app decided, at the moment an event happened. The meals, the
 * sessions and the measurements stay the truth of what the user did; the
 * snapshot is the truth of what the app concluded, and it carries the moment
 * of that conclusion.
 */

import type { BodyState } from "./coach";

/**
 * The event that caused a recomputation of the health state.
 *
 * The trigger is stored with the snapshot, so the history of the user says
 * what made each state change.
 */
export type HealthSnapshotTrigger =
  | "MEAL_LOGGED"
  | "WORKOUT_COMPLETED"
  | "BODY_MEASURED"
  | "ONBOARDING_COMPLETED";

/**
 * The nutrition target that was in force.
 *
 * The target of the snapshot is the **recalibrated** one: it is the target
 * that the engine concluded at that moment, not the number that was written
 * in the plan at the end of the onboarding.
 */
export type HealthSnapshotNutritionTarget = {
  calories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
};

/**
 * The recovery state the schedule reads.
 *
 * The state is a coarse value on purpose: the schedule needs to know whether
 * the day is light, normal or heavy. It never needs the score.
 */
export type HealthSnapshotRecovery = "GOOD" | "MODERATE" | "LOW";

/**
 * The load of the training of the user.
 *
 * The numbers are `null` when there is not enough history for them: the
 * acute load needs 7 days and the chronic load needs 28.
 */
export type HealthSnapshotLoad = {
  /** The load of the last 7 days. */
  acuteLoad: number;
  /** The average daily load of the last 28 days. */
  chronicLoad: number;
  /** The acute to chronic workload ratio. */
  acwr: number | null;
  /** The monotony of the daily load of the last 7 days. */
  monotony: number | null;
  /** The strain of the last 7 days. */
  strain: number | null;
};

/**
 * The materialized health state of a user, at a moment.
 *
 * The snapshot is a summary and never a source: it never replaces the meals,
 * the sessions and the measurements.
 */
export type HealthSnapshot = {
  /** The moment the state was computed. */
  computedAt: string;
  /** The nutrition target that was in force. */
  nutritionTarget: HealthSnapshotNutritionTarget | null;
  /** The state of the body, after the last session. */
  bodyState: BodyState | null;
  /** The recovery state the schedule reads. */
  recovery: HealthSnapshotRecovery | null;
  /** The load of the training, when there is enough history for it. */
  load: HealthSnapshotLoad | null;
  /** The daily steps goal of the plan. */
  dailySteps: number | null;
  /** The inputs the state could not use. */
  missingInputs: string[];
};
