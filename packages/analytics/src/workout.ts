/**
 * The workout analytics.
 *
 * The workout analytics read the sessions of the coach domain: what the user
 * trained, for how long and how heavy it was. The load of a session is
 * calculated by the shared coach engine, so the server and the device can
 * never disagree about it.
 */

import { calculateSessionLoad } from "@aivo/coach-content";
import type { ChartSeries, MetricConfidence, TrendResult } from "@aivo/types";

import { startOfWeek } from "./period";
import { detectTrend } from "./trends";

/** One session of the coach domain, as the analytics read it. */
export type WorkoutSessionInput = {
  /** The identifier of the session. */
  id: string;
  /** The local day of the session, as `YYYY-MM-DD`. */
  date: string;
  /** The duration of the session, in seconds. */
  durationSeconds: number;
  /** How hard the session felt, from 1 to 10. */
  perceivedExertion: number | null;
  /** The number of valid repetitions of the session. */
  validReps: number;
  /** The number of detected repetitions of the session. */
  detectedReps: number;
};

/** The inputs of the workout analytics. */
export type WorkoutAnalyticsInput = {
  /** The sessions of the period. */
  sessions: WorkoutSessionInput[];
  /** The number of sessions that were planned in the period. */
  plannedSessions: number | null;
  /** The number of sessions of the previous period. */
  previousCompletedSessions: number | null;
  /** The load of every muscle group of the period. */
  muscleLoad: { muscleGroup: string; load: number }[];
  /** The number of days of the period. */
  expectedDays: number;
};

/** The result of the workout analytics. */
export type WorkoutAnalyticsResult = {
  completedSessions: number;
  plannedSessions: number | null;
  completionRate: number | null;
  durationMinutes: number;
  averageDurationMinutes: number | null;
  sessionLoad: number;
  weeklyFrequencySeries: ChartSeries;
  loadSeries: ChartSeries;
  muscleLoad: { muscleGroup: string; load: number }[];
  previousCompletedSessions: number | null;
  frequencyTrend: TrendResult;
  confidence: MetricConfidence;
};

/**
 * The configuration of the trend of the number of sessions.
 *
 * One session more than in the previous period already means something: the
 * difference between a week of training and a week of not training is one
 * session.
 */
export const SESSION_FREQUENCY_TREND_CONFIG = {
  metricId: "workout.sessions",
  minimumSamples: 1,
  minimumAbsoluteChange: 1,
} as const;

/**
 * The share of the planned sessions that were completed.
 *
 * @returns `null` when nothing was planned: without a plan there is nothing
 * to complete.
 */
export function calculateWorkoutCompletion(
  completedSessions: number,
  plannedSessions: number | null,
): number | null {
  if (plannedSessions === null || plannedSessions <= 0) {
    return null;
  }

  return Math.max(0, Math.min(1, completedSessions / plannedSessions));
}

/**
 * The training volume of an exercise.
 *
 * The volume is the number of sets multiplied by the number of repetitions and
 * by the load. It is only meaningful for the same exercise: the volume of a
 * squat and the volume of a plank are not the same thing.
 */
export function calculateTrainingVolume(
  sets: number,
  reps: number,
  loadKg: number,
): number {
  if (sets <= 0 || reps <= 0 || loadKg <= 0) {
    return 0;
  }

  return sets * reps * loadKg;
}

/**
 * The load of a session.
 *
 * The load is the duration of the session in minutes multiplied by the
 * perceived exertion. Without an exertion, the session has no load: the
 * estimate would be a guess.
 */
export function loadOfSession(session: WorkoutSessionInput): number {
  if (session.perceivedExertion === null) {
    return 0;
  }

  return calculateSessionLoad(
    session.durationSeconds / 60,
    session.perceivedExertion,
  );
}

/**
 * Calculate the workout analytics of a period.
 */
export function calculateWorkoutAnalytics(
  input: WorkoutAnalyticsInput,
): WorkoutAnalyticsResult {
  const sessions = [...input.sessions].sort((left, right) =>
    left.date.localeCompare(right.date),
  );

  const durationSeconds = sessions.reduce(
    (total, session) => total + session.durationSeconds,
    0,
  );
  const durationMinutes = durationSeconds / 60;
  const sessionLoad = sessions.reduce(
    (total, session) => total + loadOfSession(session),
    0,
  );

  const weeklyFrequency = countPerWeek(sessions);
  const loadPerDay = countPerDay(sessions, loadOfSession);

  const frequencyTrend = detectTrend(
    SESSION_FREQUENCY_TREND_CONFIG,
    [sessions.length],
    [input.previousCompletedSessions ?? 0],
  );

  return {
    completedSessions: sessions.length,
    plannedSessions: input.plannedSessions,
    completionRate: calculateWorkoutCompletion(
      sessions.length,
      input.plannedSessions,
    ),
    durationMinutes,
    averageDurationMinutes:
      sessions.length === 0 ? null : durationMinutes / sessions.length,
    sessionLoad,
    weeklyFrequencySeries: {
      id: "workout.sessions",
      labelKey: "engineCopy.series.workout.sessions",
      unit: "sessions",
      points: weeklyFrequency,
    },
    loadSeries: {
      id: "workout.session_load",
      labelKey: "engineCopy.series.workout.session_load",
      unit: "AU",
      points: loadPerDay,
    },
    muscleLoad: [...input.muscleLoad].sort(
      (left, right) => right.load - left.load,
    ),
    previousCompletedSessions: input.previousCompletedSessions,
    frequencyTrend,
    confidence: confidenceForWorkouts(sessions.length, input.expectedDays),
  };
}

/**
 * The number of sessions of every week of the period.
 *
 * The weeks start on a Monday, so the same column of the chart always holds
 * the same weekday.
 */
export function countPerWeek(
  sessions: WorkoutSessionInput[],
): { timestamp: string; value: number }[] {
  const counts = new Map<string, number>();

  for (const session of sessions) {
    const week = startOfWeek(session.date);
    counts.set(week, (counts.get(week) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([timestamp, value]) => ({ timestamp, value }));
}

/**
 * The load of every day of the period.
 */
export function countPerDay(
  sessions: WorkoutSessionInput[],
  load: (session: WorkoutSessionInput) => number,
): { timestamp: string; value: number }[] {
  const loads = new Map<string, number>();

  for (const session of sessions) {
    loads.set(
      session.date,
      (loads.get(session.date) ?? 0) + load(session),
    );
  }

  return [...loads.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([timestamp, value]) => ({ timestamp, value }));
}

/**
 * The confidence of a workout analysis.
 */
export function confidenceForWorkouts(
  sessionCount: number,
  expectedDays: number,
): MetricConfidence {
  if (sessionCount >= 4) {
    return "high";
  }

  if (sessionCount >= 2) {
    return "medium";
  }

  if (sessionCount === 1) {
    return "low";
  }

  return expectedDays > 0 ? "low" : "low";
}
