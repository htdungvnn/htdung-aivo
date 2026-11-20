/**
 * The recovery analytics.
 *
 * The recovery is a coaching estimate of how ready the user is for the next
 * session. It is never a medical assessment, and it always carries the
 * inputs it could not use, so the user is never shown a confident number
 * built on data that is not there.
 *
 * The score of the user comes from the shared coach engine, so the device and
 * the server can never disagree about it. The per muscle group recovery is
 * calculated here, because the coach engine only looks at the whole session.
 */

import { estimateRecovery } from "@aivo/coach-content";
import type {
  MetricConfidence,
  MuscleRecovery,
  RecoveryState,
} from "@aivo/types";

/** One session of the coach domain, as the recovery reads it. */
export type RecoverySessionInput = {
  id: string;
  /** The local day of the session, as `YYYY-MM-DD`. */
  date: string;
  /** The load of the session, in arbitrary units. */
  load: number;
  /** The load of every muscle group of the session. */
  muscleLoad: { muscleGroup: string; load: number }[];
};

/** The inputs of the recovery analytics. */
export type RecoveryAnalyticsInput = {
  /** The sessions of the period, most recent last. */
  sessions: RecoverySessionInput[];
  /** The hours since the last session of the user. */
  hoursSinceLastSession: number | null;
  /** How sore the user reported to be, from 1 to 10. */
  soreness: number | null;
  /** How energetic the user reported to be, from 1 to 10. */
  energy: number | null;
  /** The hours of sleep of the last night. */
  sleepHours: number | null;
  /** How much of the protein target is still missing, in grams. */
  proteinRemainingGrams: number | null;
  /** How many calories are still missing for the day. */
  caloriesRemaining: number | null;
  /** The number of days of the period. */
  expectedDays: number;
  /**
   * The acute to chronic workload ratio of the user.
   *
   * The ratio is `null` when the user has less than 28 days of history: the
   * ratio would move with a single session, so it stays missing.
   */
  acwr?: number | null;
};

/** The result of the recovery analytics. */
export type RecoveryAnalyticsResult = {
  state: RecoveryState;
  muscles: MuscleRecovery[];
  timeline: { date: string; state: RecoveryState }[];
  missingInputs: string[];
  confidence: MetricConfidence;
};

/**
 * The thresholds of the recovery states.
 *
 * The states are what the user reads; the score stays internal.
 */
export const RECOVERY_STATE_THRESHOLDS: {
  minimum: number;
  state: RecoveryState;
}[] = [
  { minimum: 80, state: "ready" },
  { minimum: 65, state: "mostly_ready" },
  { minimum: 45, state: "moderate_recovery_needed" },
  { minimum: 0, state: "recovery_recommended" },
];

/**
 * The number of hours after which a muscle group is considered rested.
 */
export const RECOVERY_WINDOW_HOURS = 48;

/**
 * The number of missing inputs above which the estimate is not presented as
 * a state at all.
 */
export const RECOVERY_INSUFFICIENT_INPUTS = 4;

/**
 * Map a score onto a recovery state.
 */
export function recoveryStateForScore(score: number): RecoveryState {
  const match = RECOVERY_STATE_THRESHOLDS.find(
    (threshold) => score >= threshold.minimum,
  );

  return match?.state ?? "recovery_recommended";
}

/**
 * The recovery score of the user.
 *
 * The score comes from the shared coach engine, so the server and the device
 * read the same number. Every penalty of that engine is clamped, so a
 * strange input can never produce a score outside of the range.
 */
export function calculateRecoveryScore(
  input: RecoveryAnalyticsInput,
): { score: number; factors: string[]; missingInputs: string[] } {
  const estimate = estimateRecovery({
    sessionLoad: recentSessionLoad(input.sessions),
    hoursSinceLastSession: input.hoursSinceLastSession,
    soreness: input.soreness,
    energy: input.energy,
    sleepHours: input.sleepHours,
    proteinRemainingGrams: input.proteinRemainingGrams,
    caloriesRemaining: input.caloriesRemaining,
    nutritionOnTrack:
      input.caloriesRemaining === null
        ? null
        : input.caloriesRemaining >= -200,
  });

  const factors = [...estimate.factors];
  const missingInputs = [...estimate.missingInputs];

  // The load of the week is a factor of its own: a user whose acute load
  // is far above their chronic one is not ready, even when the session of
  // yesterday was light.
  const acwrPenalty = acwrPenaltyOf(input.acwr ?? null);

  const score = Math.max(0, Math.min(100, estimate.score - acwrPenalty));

  if (acwrPenalty > 0) {
    factors.push("workload_spike");
  }

  return { score, factors, missingInputs };
}

/**
 * The penalty of an acute to chronic workload ratio.
 *
 * The penalty is only applied above the caution threshold of the ratio: below
 * it the load is normal, and above it the body is carrying more than it is
 * used to. The penalty is clamped, so a strange ratio never produces a score
 * outside of the range.
 */
export const ACWR_CAUTION_THRESHOLD = 1.3;

/**
 * The penalty of a workload ratio at the high risk threshold.
 */
export const ACWR_PENALTY_MAX = 20;

/**
 * The ratio at which the penalty reaches its maximum.
 */
export const ACWR_PENALTY_REFERENCE = 1.8;

/**
 * The penalty of a workload ratio.
 *
 * @returns The penalty, or `0` when the ratio is missing or normal.
 */
export function acwrPenaltyOf(acwr: number | null): number {
  if (acwr === null || acwr <= ACWR_CAUTION_THRESHOLD) {
    return 0;
  }

  return Math.min(
    ACWR_PENALTY_MAX,
    ((acwr - ACWR_CAUTION_THRESHOLD) /
      (ACWR_PENALTY_REFERENCE - ACWR_CAUTION_THRESHOLD)) *
      ACWR_PENALTY_MAX,
  );
}

/**
 * The recovery of every muscle group.
 *
 * The recovery of a group depends on the load it received and on the time
 * since the last session that trained it.
 */
export function calculateMuscleRecovery(
  sessions: RecoverySessionInput[],
  hoursSinceLastSession: number | null,
): MuscleRecovery[] {
  const loads = new Map<string, number>();
  const lastTrained = new Map<string, number>();

  // The sessions are ordered from the oldest to the most recent, so the last
  // session of a group is the one that trained it last.
  sessions.forEach((session, index) => {
    for (const muscle of session.muscleLoad) {
      loads.set(
        muscle.muscleGroup,
        (loads.get(muscle.muscleGroup) ?? 0) + muscle.load,
      );
      lastTrained.set(muscle.muscleGroup, index);
    }
  });

  return [...loads.entries()]
    .map(([muscleGroup, load]) => {
      const index = lastTrained.get(muscleGroup) ?? 0;
      const sessionsSince = sessions.length - 1 - index;
      const hours = hoursSinceLastSession ?? sessionsSince * 48;

      return {
        muscleGroup,
        state: recoveryStateForMuscle(load, hours),
        recentLoad: Math.round(load),
        hoursSinceLastLoad: Math.round(hours),
        confidence: sessions.length >= 3 ? ("medium" as const) : ("low" as const),
      };
    })
    .sort((left, right) => right.recentLoad - left.recentLoad);
}

/**
 * The state of a muscle group, from its load and the time since its last
 * training.
 */
export function recoveryStateForMuscle(
  load: number,
  hoursSinceLastLoad: number,
): RecoveryState {
  if (load <= 0) {
    return "ready";
  }

  if (hoursSinceLastLoad >= RECOVERY_WINDOW_HOURS) {
    return "ready";
  }

  // A heavy group that was trained recently is the one that needs the most
  // recovery.
  const normalizedLoad = Math.min(1, load / 400);
  const normalizedRecency = Math.min(
    1,
    hoursSinceLastLoad / RECOVERY_WINDOW_HOURS,
  );

  const strain = normalizedLoad * (1 - normalizedRecency);

  if (strain >= 0.66) {
    return "recovery_recommended";
  }

  if (strain >= 0.4) {
    return "moderate_recovery_needed";
  }

  if (strain >= 0.2) {
    return "mostly_ready";
  }

  return "ready";
}

/**
 * The load of the most recent session.
 */
export function recentSessionLoad(sessions: RecoverySessionInput[]): number {
  if (sessions.length === 0) {
    return 0;
  }

  const last = sessions[sessions.length - 1]!;

  return last.load;
}

/**
 * The state of every day of the period.
 *
 * The timeline is built from the load of the sessions of the day: a day
 * without a session is a rested day.
 */
export function buildRecoveryTimeline(
  sessions: RecoverySessionInput[],
  days: string[],
): { date: string; state: RecoveryState }[] {
  const loadPerDay = new Map<string, number>();

  for (const session of sessions) {
    loadPerDay.set(
      session.date,
      (loadPerDay.get(session.date) ?? 0) + session.load,
    );
  }

  return days.map((date) => {
    const load = loadPerDay.get(date) ?? 0;

    if (load <= 0) {
      return { date, state: "ready" as RecoveryState };
    }

    return {
      date,
      state: recoveryStateForMuscle(load, 0),
    };
  });
}

/**
 * Calculate the recovery analytics of a period.
 */
export function calculateRecoveryAnalytics(
  input: RecoveryAnalyticsInput,
  days: string[],
): RecoveryAnalyticsResult {
  const { score, missingInputs } = calculateRecoveryScore(input);

  const state =
    missingInputs.length >= RECOVERY_INSUFFICIENT_INPUTS
      ? "insufficient_data"
      : recoveryStateForScore(score);

  const muscles = calculateMuscleRecovery(
    input.sessions,
    input.hoursSinceLastSession,
  );

  return {
    state,
    muscles,
    timeline: buildRecoveryTimeline(input.sessions, days),
    missingInputs,
    confidence: confidenceForRecovery(missingInputs.length),
  };
}

/**
 * The confidence of a recovery estimate.
 *
 * The confidence depends on the number of inputs the estimate could not use:
 * an estimate built on two inputs is a guess.
 */
export function confidenceForRecovery(missingInputs: number): MetricConfidence {
  if (missingInputs <= 1) {
    return "high";
  }

  if (missingInputs <= 3) {
    return "medium";
  }

  return "low";
}