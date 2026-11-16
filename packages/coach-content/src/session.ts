/**
 * The view model of a workout session.
 *
 * The API stores the metrics of a session and sends them back. The clients
 * must never recompute them: the summary the server derived is the truth, and
 * a tampered client must not be able to change it.
 *
 * The view model below only arranges what the server sent. It groups the
 * exercises, it names them and it counts the form issues, so the Web app and
 * the Mobile app show the same session in the same way.
 */

import type {
  ExerciseId,
  ExerciseSessionMetric,
  WorkoutSession,
} from "@aivo/types";

/**
 * One exercise of a session, as the clients show it.
 */
export type SessionExerciseView = {
  /** The exercise the metrics belong to. */
  exerciseId: ExerciseId;
  /** The number of sets the user did. */
  sets: number;
  /** The number of repetitions the user aimed for, when there was a target. */
  targetReps: number | null;
  /** The number of repetitions the camera detected. */
  detectedReps: number;
  /** The number of repetitions that met the completion rule. */
  validReps: number;
  /** The share of the detected repetitions that met the rule, from 0 to 1. */
  validRepRate: number | null;
  /** The average duration of a repetition, in milliseconds. */
  averageRepDurationMs: number | null;
  /** The lowest angle of the range of motion, in degrees. */
  minimumAngle: number | null;
  /** The highest angle of the range of motion, in degrees. */
  maximumAngle: number | null;
  /** The form issues the camera detected, most frequent first. */
  formIssues: { ruleId: string; count: number }[];
};

/**
 * The session, as the clients show it.
 */
export type SessionView = {
  /** The identifier of the session. */
  id: string;
  /** The identifier the device generated. */
  sessionId: string;
  /** The moment the session started. */
  startedAt: string;
  /** The moment the session ended. */
  completedAt: string;
  /** The duration of the session, in seconds. */
  durationSeconds: number;
  /** The duration of the session, in whole minutes. */
  durationMinutes: number;
  /** How hard the session felt, from 1 to 10. */
  perceivedExertion: number | null;
  /** The platform the session was measured on. */
  devicePlatform: string;
  /** The exercises of the session. */
  exercises: SessionExerciseView[];
  /** The total number of detected repetitions. */
  totalReps: number;
  /** The total number of repetitions that met the completion rule. */
  validReps: number;
  /** The share of the repetitions that met the rule, from 0 to 1. */
  validRepRate: number | null;
  /** The number of exercises of the session. */
  exerciseCount: number;
  /** The completion rate the server derived, from 0 to 1. */
  completionRate: number;
  /** The total number of form issues of the session. */
  formIssueCount: number;
};

/**
 * The share of the repetitions that met the completion rule.
 *
 * Without a repetition there is no share: the value is missing rather than
 * zero, because zero would say the user failed every repetition.
 */
export function validRepRate(
  validReps: number,
  detectedReps: number,
): number | null {
  if (detectedReps <= 0) {
    return null;
  }

  return Math.round((validReps / detectedReps) * 100) / 100;
}

/**
 * The form issues of an exercise, most frequent first.
 *
 * The order is stable, so two clients show the same issue first.
 */
export function sortFormIssues(
  issues: readonly { ruleId: string; count: number }[],
): { ruleId: string; count: number }[] {
  return [...issues].sort((left, right) =>
    left.count === right.count
      ? left.ruleId.localeCompare(right.ruleId)
      : right.count - left.count,
  );
}

/**
 * One exercise of a session, as the clients show it.
 */
export function sessionExerciseView(
  exercise: ExerciseSessionMetric,
): SessionExerciseView {
  return {
    exerciseId: exercise.exerciseId,
    sets: exercise.sets,
    targetReps: exercise.targetReps,
    detectedReps: exercise.detectedReps,
    validReps: exercise.validReps,
    validRepRate: validRepRate(exercise.validReps, exercise.detectedReps),
    averageRepDurationMs: exercise.averageRepDurationMs,
    minimumAngle: exercise.averageRangeOfMotion.minimumAngle,
    maximumAngle: exercise.averageRangeOfMotion.maximumAngle,
    formIssues: sortFormIssues(exercise.formIssues),
  };
}

/**
 * The session, as the clients show it.
 *
 * The totals come from the summary the server derived. The share of the valid
 * repetitions is the one value the clients derive, because it is a ratio of
 * two numbers the server already sent and it is never stored.
 */
export function sessionView(session: WorkoutSession): SessionView {
  const exercises = session.exercises.map(sessionExerciseView);

  return {
    id: session.id,
    sessionId: session.sessionId,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    durationSeconds: session.durationSeconds,
    durationMinutes: Math.round(session.durationSeconds / 60),
    perceivedExertion: session.perceivedExertion,
    devicePlatform: session.devicePlatform,
    exercises,
    totalReps: session.summary.totalReps,
    validReps: session.summary.validReps,
    validRepRate: validRepRate(
      session.summary.validReps,
      session.summary.totalReps,
    ),
    exerciseCount: session.summary.exerciseCount,
    completionRate: session.summary.completionRate,
    formIssueCount: exercises.reduce(
      (total, exercise) =>
        total +
        exercise.formIssues.reduce((sum, issue) => sum + issue.count, 0),
      0,
    ),
  };
}

/**
 * The sessions of the user, most recent first.
 *
 * The API already sorts them, but the clients keep the order explicit, so a
 * session that was uploaded late never jumps to the top by accident.
 */
export function sessionViews(
  sessions: readonly WorkoutSession[],
): SessionView[] {
  return [...sessions]
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt))
    .map(sessionView);
}
