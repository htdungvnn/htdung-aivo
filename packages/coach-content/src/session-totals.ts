/**
 * The aggregates of the workout sessions.
 *
 * The history screen answers "how much did I train, and how well?". The
 * answers are derived from the sessions the server already sent, so the
 * client never recounts a repetition and never rates a session on its own.
 *
 * The aggregates live here, next to the view model of a session, so the Web
 * app and the Mobile app read the same history.
 */

import type { SessionView } from "./session";

/**
 * The totals of a set of sessions.
 */
export type SessionTotals = {
  /** The number of sessions. */
  sessionCount: number;
  /** The total number of detected repetitions. */
  totalReps: number;
  /** The total number of repetitions that met the completion rule. */
  validReps: number;
  /**
   * The share of the repetitions that met the rule, from 0 to 1.
   *
   * The value is `null` when there is no repetition at all: a share of zero
   * would say the user failed every repetition.
   */
  validRepRate: number | null;
  /** The total number of minutes of training. */
  totalMinutes: number;
  /** The total number of form issues the camera detected. */
  formIssueCount: number;
  /**
   * The average quality of the sessions, from 0 to 1.
   *
   * The value is `null` when there is no session at all.
   */
  averageCompletionRate: number | null;
};

/**
 * The totals of a set of sessions.
 *
 * The function is pure: it reads the sessions and returns the sums. It never
 * reads a clock and never calls the network.
 */
export function sessionTotals(
  sessions: readonly SessionView[],
): SessionTotals {
  const totalReps = sessions.reduce((total, session) => total + session.totalReps, 0);
  const validReps = sessions.reduce(
    (total, session) => total + session.validReps,
    0,
  );

  return {
    sessionCount: sessions.length,
    totalReps,
    validReps,
    validRepRate:
      totalReps === 0 ? null : Math.round((validReps / totalReps) * 100) / 100,
    totalMinutes: sessions.reduce(
      (total, session) => total + session.durationMinutes,
      0,
    ),
    formIssueCount: sessions.reduce(
      (total, session) => total + session.formIssueCount,
      0,
    ),
    averageCompletionRate:
      sessions.length === 0
        ? null
        : Math.round(
            (sessions.reduce(
              (total, session) => total + session.completionRate,
              0,
            ) /
              sessions.length) *
              100,
          ) / 100,
  };
}

/**
 * The sessions of a set, grouped by the exercise they trained.
 *
 * The groups are ordered by the number of sessions, so the exercise the user
 * trained most is the first one.
 */
export function sessionsByExercise(
  sessions: readonly SessionView[],
): { exerciseId: string; sessionCount: number }[] {
  const counts = new Map<string, number>();

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      counts.set(
        exercise.exerciseId,
        (counts.get(exercise.exerciseId) ?? 0) + 1,
      );
    }
  }

  return [...counts.entries()]
    .map(([exerciseId, sessionCount]) => ({ exerciseId, sessionCount }))
    .sort((left, right) =>
      left.sessionCount === right.sessionCount
        ? left.exerciseId.localeCompare(right.exerciseId)
        : right.sessionCount - left.sessionCount,
    );
}

/**
 * The trend of the quality of the sessions, most recent last.
 *
 * The series is the shape a chart draws: one point per session, with the
 * date of the session as the label. The values are the completion rates the
 * server derived, so the chart never invents a score.
 */
export function sessionQualityTrend(
  sessions: readonly SessionView[],
): { date: string; value: number }[] {
  return [...sessions]
    .sort((left, right) => left.completedAt.localeCompare(right.completedAt))
    .map((session) => ({
      date: session.completedAt.slice(0, 10),
      value: session.completionRate,
    }));
}
