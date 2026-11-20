/**
 * The materialized health state.
 *
 * The function of this module builds the snapshot of a user from the inputs
 * the API gathered. It is pure: it never reads the database, never calls the
 * network and never reads the clock. The API passes the moment it computes
 * the state at, so the same inputs always produce the same snapshot.
 */

import type {
  BodyState,
  HealthSnapshot,
  HealthSnapshotLoad,
  HealthSnapshotNutritionTarget,
  HealthSnapshotRecovery,
} from "@aivo/types";

import {
  calculateLoadAnalytics,
  type LoadDayInput,
} from "./load-analytics";

/**
 * The inputs of the snapshot.
 *
 * Every input is optional, because a user may have none of them: a user who
 * never logged a meal and never trained has a snapshot without a target and
 * without a state.
 */
export type HealthSnapshotInput = {
  /** The moment the state was computed, as an ISO timestamp. */
  computedAt: string;
  /** The local day of the state, as `YYYY-MM-DD`. */
  date: string;
  /** The nutrition target that was in force. */
  nutritionTarget: HealthSnapshotNutritionTarget | null;
  /** The state of the body, after the last session. */
  bodyState: BodyState | null;
  /** The load of every day of the training, most recent last. */
  loadDays: LoadDayInput[];
  /** The daily steps goal of the plan. */
  dailySteps: number | null;
  /** The inputs the state could not use. */
  missingInputs: string[];
};

/**
 * The recovery state the schedule reads.
 *
 * The state comes from the load of the last day: a heavy day needs a lighter
 * one, a light day needs nothing. The thresholds are the ones the schedule
 * already used, so the two can never disagree.
 */
export const SNAPSHOT_RECOVERY_THRESHOLDS = {
  /** The minutes of training above which the day was heavy. */
  heavyMinutes: 90,
  /** The minutes of training above which the day was normal. */
  normalMinutes: 45,
} as const;

/**
 * The state of the body, as the readiness category of the engine.
 *
 * The category is what the state already calculated, so the schedule and the
 * coach read the same number.
 */
export function snapshotRecoveryOf(
  bodyState: BodyState | null,
): HealthSnapshotRecovery | null {
  if (!bodyState) {
    return null;
  }

  switch (bodyState.readiness) {
    case "READY":
      return "GOOD";
    case "MOSTLY_READY":
      return "GOOD";
    case "MODERATE_RECOVERY_NEEDED":
      return "MODERATE";
    case "RECOVERY_RECOMMENDED":
      return "LOW";
    case "INSUFFICIENT_DATA":
      return null;
  }
}

/**
 * The load of the snapshot.
 *
 * The load needs the history of the training, so it is `null` when the user
 * never trained.
 */
export function snapshotLoadOf(
  loadDays: LoadDayInput[],
  date: string,
): HealthSnapshotLoad | null {
  const load = calculateLoadAnalytics(loadDays, date);

  if (!load) {
    return null;
  }

  return load;
}

/**
 * Build the snapshot of a user.
 *
 * The function is the only place where the snapshot is assembled, so the
 * report, the schedule and the history always read the same numbers.
 */
export function buildHealthSnapshot(
  input: HealthSnapshotInput,
): HealthSnapshot {
  return {
    computedAt: input.computedAt,
    nutritionTarget: input.nutritionTarget,
    bodyState: input.bodyState,
    recovery: snapshotRecoveryOf(input.bodyState),
    load: snapshotLoadOf(input.loadDays, input.date),
    dailySteps: input.dailySteps,
    missingInputs: [...new Set(input.missingInputs)],
  };
}
