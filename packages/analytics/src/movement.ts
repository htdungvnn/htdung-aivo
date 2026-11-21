/**
 * The movement analytics.
 *
 * The movement analytics read the metrics the device derived from the camera:
 * the detected repetitions, the valid repetitions, the form issues and the
 * quality of the movement. The quality score is the one of the shared coach
 * engine, so the device and the server never disagree about it.
 */

import { calculateMovementQuality, measureConsistency } from "@aivo/coach-content";
import type {
  ChartSeries,
  MetricConfidence,
  TrendDirection,
  TrendResult,
} from "@aivo/types";

import { detectTrend } from "./trends";

/** The metrics of one exercise of a session. */
export type MovementExerciseInput = {
  exerciseId: string;
  detectedReps: number;
  validReps: number;
  /** The average duration of a repetition, in milliseconds. */
  averageRepDurationMs: number | null;
  /** The smallest angle the movement reached, in degrees. */
  minimumAngle: number | null;
  /** The largest angle the movement reached, in degrees. */
  maximumAngle: number | null;
  /** The form issues that were detected. */
  formIssues: { ruleId: string; count: number }[];
};

/** One session of the coach domain, as the movement analytics read it. */
export type MovementSessionInput = {
  id: string;
  /** The local day of the session, as `YYYY-MM-DD`. */
  date: string;
  exercises: MovementExerciseInput[];
};

/** The inputs of the movement analytics. */
export type MovementAnalyticsInput = {
  /** The sessions of the period. */
  sessions: MovementSessionInput[];
  /** The sessions of the previous period. */
  previousSessions: MovementSessionInput[];
};

/** The result of the movement analytics. */
export type MovementAnalyticsResult = {
  quality: number | null;
  validRepRate: number | null;
  detectedReps: number;
  validReps: number;
  qualityTrend: TrendResult;
  qualitySeries: ChartSeries;
  formIssues: { ruleId: string; count: number }[];
  formIssueTrends: { ruleId: string; direction: TrendDirection }[];
  confidence: MetricConfidence;
};

/**
 * The configuration of the trend of the movement quality.
 */
export const MOVEMENT_QUALITY_TREND_CONFIG = {
  metricId: "movement.quality",
  minimumSamples: 2,
  minimumAbsoluteChange: 2,
} as const;

/**
 * The configuration of the trend of a form issue.
 *
 * The issues are compared over the four latest sessions of each period: the
 * issues of a year ago say nothing about the movement of today.
 */
export const FORM_ISSUE_TREND_CONFIG = {
  metricId: "movement.form_issue",
  minimumSamples: 1,
  minimumAbsoluteChange: 1,
} as const;

/**
 * The number of sessions the comparison of a form issue looks at.
 */
export const FORM_ISSUE_TREND_SESSIONS = 4;

/**
 * The share of the repetitions that met the completion rule.
 *
 * @returns `null` when no repetition was detected: a rate against zero is
 * not a number.
 */
export function calculateValidRepRate(
  detectedReps: number,
  validReps: number,
): number | null {
  if (detectedReps <= 0) {
    return null;
  }

  return Math.max(0, Math.min(1, validReps / detectedReps));
}

/**
 * The quality of the movement of one session.
 *
 * @returns `null` when the session has no repetition: there is nothing to
 * score.
 */
export function calculateSessionQuality(
  exercises: MovementExerciseInput[],
): number | null {
  const detectedReps = exercises.reduce(
    (total, exercise) => total + exercise.detectedReps,
    0,
  );
  const validReps = exercises.reduce(
    (total, exercise) => total + exercise.validReps,
    0,
  );
  const formIssueCount = exercises.reduce(
    (total, exercise) =>
      total +
      exercise.formIssues.reduce((sum, issue) => sum + issue.count, 0),
    0,
  );

  return calculateMovementQuality({
    validRepRatio:
      detectedReps === 0 ? 0 : Math.max(0, Math.min(1, validReps / detectedReps)),
    romConsistency: measureConsistency(
      exercises
        .map((exercise) => exercise.minimumAngle)
        .filter((angle): angle is number => angle !== null),
    ),
    tempoConsistency: measureConsistency(
      exercises
        .map((exercise) => exercise.averageRepDurationMs)
        .filter((duration): duration is number => duration !== null),
    ),
    formIssueCount,
    totalReps: detectedReps,
  });
}

/**
 * The number of occurrences of every form issue of a set of sessions.
 */
export function aggregateFormIssues(
  sessions: MovementSessionInput[],
): { ruleId: string; count: number }[] {
  const counts = new Map<string, number>();

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      for (const issue of exercise.formIssues) {
        counts.set(issue.ruleId, (counts.get(issue.ruleId) ?? 0) + issue.count);
      }
    }
  }

  return [...counts.entries()]
    .map(([ruleId, count]) => ({ ruleId, count }))
    .sort((left, right) => right.count - left.count);
}

/**
 * Compare the form issues of two sets of sessions.
 *
 * The comparison uses the four latest sessions of each set: the issues of a
 * year ago say nothing about the movement of today.
 */
export function compareFormIssues(
  currentSessions: MovementSessionInput[],
  previousSessions: MovementSessionInput[],
): { ruleId: string; direction: TrendDirection }[] {
  const current = aggregateFormIssues(
    currentSessions.slice(-FORM_ISSUE_TREND_SESSIONS),
  );
  const previous = aggregateFormIssues(
    previousSessions.slice(-FORM_ISSUE_TREND_SESSIONS),
  );

  const ruleIds = [
    ...new Set([...current.map((issue) => issue.ruleId), ...previous.map((issue) => issue.ruleId)]),
  ];

  return ruleIds.map((ruleId) => {
    const currentCount = current.find((issue) => issue.ruleId === ruleId)?.count ?? 0;
    const previousCount =
      previous.find((issue) => issue.ruleId === ruleId)?.count ?? 0;

    const trend = detectTrend(
      FORM_ISSUE_TREND_CONFIG,
      [currentCount],
      [previousCount],
    );

    return { ruleId, direction: trend.direction };
  });
}

/**
 * Calculate the movement analytics of a period.
 */
export function calculateMovementAnalytics(
  input: MovementAnalyticsInput,
): MovementAnalyticsResult {
  const sessions = [...input.sessions].sort((left, right) =>
    left.date.localeCompare(right.date),
  );

  const detectedReps = sessions.reduce(
    (total, session) =>
      total +
      session.exercises.reduce(
        (sum, exercise) => sum + exercise.detectedReps,
        0,
      ),
    0,
  );
  const validReps = sessions.reduce(
    (total, session) =>
      total +
      session.exercises.reduce((sum, exercise) => sum + exercise.validReps, 0),
    0,
  );

  const qualityPerSession = sessions.map((session) =>
    calculateSessionQuality(session.exercises),
  );

  const knownQualities = qualityPerSession.filter(
    (quality): quality is number => quality !== null,
  );

  const quality =
    knownQualities.length === 0
      ? null
      : knownQualities.reduce((sum, value) => sum + value, 0) /
        knownQualities.length;

  const qualitySeries: ChartSeries = {
    id: "movement.quality",
    labelKey: "engineCopy.series.movement.quality",
    unit: "/100",
    points: sessions.map((session, index) => ({
      timestamp: session.date,
      value: qualityPerSession[index] ?? null,
    })),
  };

  const previousQualities = input.previousSessions
    .map((session) => calculateSessionQuality(session.exercises))
    .filter((quality): quality is number => quality !== null);

  const qualityTrend = detectTrend(
    MOVEMENT_QUALITY_TREND_CONFIG,
    knownQualities,
    previousQualities,
  );

  return {
    quality,
    validRepRate: calculateValidRepRate(detectedReps, validReps),
    detectedReps,
    validReps,
    qualityTrend,
    qualitySeries,
    formIssues: aggregateFormIssues(sessions),
    formIssueTrends: compareFormIssues(sessions, input.previousSessions),
    confidence: confidenceForMovement(sessions.length),
  };
}

/**
 * The confidence of a movement analysis.
 */
export function confidenceForMovement(sessionCount: number): MetricConfidence {
  if (sessionCount >= 4) {
    return "high";
  }

  if (sessionCount >= 2) {
    return "medium";
  }

  return "low";
}
