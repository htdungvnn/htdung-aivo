/**
 * The insight engine.
 *
 * An insight describes what the data shows. It never suggests an action: the
 * action is the job of the AI Coach, and the separation keeps the two from
 * drifting into the same thing.
 *
 * Every insight carries its evidence and a priority, so the overview can show
 * the three that matter without hiding the numbers they are based on.
 *
 * The engine never writes a sentence: an insight carries the descriptor of
 * its title and of its explanation, and the client writes the words.
 */

import type {
  AnalysisDomain,
  AnalysisInsight,
  CopyDescriptor,
  InsightEvidence,
  InsightType,
} from "@aivo/types";

/**
 * The priorities of the insights.
 *
 * The order is the order of the specification: a safety related state comes
 * first, the progress towards the goal comes second, and the habits come
 * last.
 */
export const INSIGHT_PRIORITIES = {
  recovery: 90,
  goal: 80,
  nutrition: 60,
  workout: 50,
  movement: 40,
  body: 30,
  activity: 20,
} as const;

/**
 * The inputs of one insight.
 */
export type InsightInput = {
  id: string;
  category: AnalysisDomain;
  type: InsightType;
  /** The title of the insight, described and not written. */
  title: CopyDescriptor;
  /** The explanation of the insight, described and not written. */
  message: CopyDescriptor;
  evidence: InsightEvidence[];
  createdAt: string;
};

/**
 * Build an insight with its priority.
 *
 * The priority comes from the category of the insight, so two insights of the
 * same category are always equally important.
 */
export function buildInsight(input: InsightInput): AnalysisInsight {
  return {
    id: input.id,
    category: input.category,
    type: input.type,
    title: input.title,
    message: input.message,
    evidence: input.evidence,
    priority: INSIGHT_PRIORITIES[input.category] ?? 0,
    createdAt: input.createdAt,
  };
}

/**
 * Sort the insights by priority, the most important first.
 *
 * The order inside a priority is stable, so the overview never reshuffles the
 * insights of the same category between two requests.
 */
export function sortInsights(insights: AnalysisInsight[]): AnalysisInsight[] {
  return [...insights].sort((left, right) => {
    if (right.priority !== left.priority) {
      return right.priority - left.priority;
    }

    return left.id.localeCompare(right.id);
  });
}

/**
 * The number of insights the overview shows.
 *
 * The overview answers the question that matters now: three to five insights,
 * not dozens.
 */
export const OVERVIEW_INSIGHT_LIMIT = 5;

/**
 * The insights of the overview.
 */
export function topInsights(
  insights: AnalysisInsight[],
  limit = OVERVIEW_INSIGHT_LIMIT,
): AnalysisInsight[] {
  return sortInsights(insights).slice(0, limit);
}

/** The trend of a metric, as the insight rules read it. */
export type InsightTrend = "up" | "down" | "stable" | "insufficient_data";

/**
 * The inputs of the insight engine.
 */
export type InsightEngineInput = {
  /** The weight of the user, in kilograms. */
  currentWeightKg: number | null;
  /** The change of the weight over the period, in kilograms. */
  weightChangeKg: number | null;
  /** The trend of the weight. */
  weightTrend: InsightTrend;
  /** The progress towards the goal, from 0 to 1. */
  goalProgress: number | null;
  /** The share of the tracked days that stayed inside the calorie band. */
  calorieAdherence: number | null;
  /** The share of the tracked days that reached the protein target. */
  proteinAdherence: number | null;
  /** The number of sessions of the period. */
  completedSessions: number;
  /** The number of sessions of the previous period. */
  previousCompletedSessions: number | null;
  /** The quality of the movement of the period, from 0 to 100. */
  movementQuality: number | null;
  /** The trend of the movement quality. */
  movementTrend: InsightTrend;
  /** The state of the recovery. */
  recoveryState:
    | "ready"
    | "mostly_ready"
    | "moderate_recovery_needed"
    | "recovery_recommended"
    | "insufficient_data";
  /** The moment the insights were calculated. */
  createdAt: string;
};

/**
 * The thresholds of the insight rules.
 */
export const INSIGHT_THRESHOLDS = {
  /** The adherence below which the calories are called out. */
  calorieAdherenceMinimum: 0.6,
  /** The adherence below which the protein is called out. */
  proteinAdherenceMinimum: 0.6,
  /** The progress towards the goal below which the goal is called out. */
  goalProgressMinimum: 0.25,
} as const;

/**
 * Build the insights of a period.
 *
 * Every rule reads the metrics the engine calculated and never a raw value:
 * an insight can only report what the analysis already knows.
 */
export function buildInsights(input: InsightEngineInput): AnalysisInsight[] {
  const insights: AnalysisInsight[] = [];

  if (input.recoveryState === "recovery_recommended") {
    insights.push(
      buildInsight({
        id: "recovery-recommended",
        category: "recovery",
        type: "attention",
        title: { key: "engineCopy.analysis.recovery.title" },
        message: { key: "engineCopy.analysis.recovery.message" },
        evidence: [
          { metric: "recovery.state", current: 1, unit: "state" },
        ],
        createdAt: input.createdAt,
      }),
    );
  }

  if (
    input.goalProgress !== null &&
    input.goalProgress < INSIGHT_THRESHOLDS.goalProgressMinimum
  ) {
    insights.push(
      buildInsight({
        id: "goal-progress-low",
        category: "goal",
        type: "attention",
        title: { key: "engineCopy.analysis.goal.title" },
        message: {
          key: "engineCopy.analysis.goal.message",
          vars: { percent: Math.round(input.goalProgress * 100) },
        },
        evidence: [
          {
            metric: "goal.progress",
            current: Math.round(input.goalProgress * 100),
            unit: "percent",
          },
        ],
        createdAt: input.createdAt,
      }),
    );
  }

  if (
    input.proteinAdherence !== null &&
    input.proteinAdherence < INSIGHT_THRESHOLDS.proteinAdherenceMinimum
  ) {
    insights.push(
      buildInsight({
        id: "protein-adherence-low",
        category: "nutrition",
        type: "attention",
        title: { key: "engineCopy.analysis.protein.title" },
        message: {
          key: "engineCopy.analysis.protein.message",
          vars: { percent: Math.round(input.proteinAdherence * 100) },
        },
        evidence: [
          {
            metric: "nutrition.protein_adherence",
            current: Math.round(input.proteinAdherence * 100),
            unit: "percent",
          },
        ],
        createdAt: input.createdAt,
      }),
    );
  }

  if (
    input.calorieAdherence !== null &&
    input.calorieAdherence < INSIGHT_THRESHOLDS.calorieAdherenceMinimum
  ) {
    insights.push(
      buildInsight({
        id: "calorie-adherence-low",
        category: "nutrition",
        type: "attention",
        title: { key: "engineCopy.analysis.calorie.title" },
        message: {
          key: "engineCopy.analysis.calorie.message",
          vars: { percent: Math.round(input.calorieAdherence * 100) },
        },
        evidence: [
          {
            metric: "nutrition.calorie_adherence",
            current: Math.round(input.calorieAdherence * 100),
            unit: "percent",
          },
        ],
        createdAt: input.createdAt,
      }),
    );
  }

  if (
    input.previousCompletedSessions !== null &&
    input.completedSessions > input.previousCompletedSessions
  ) {
    insights.push(
      buildInsight({
        id: "workout-consistency-improved",
        category: "workout",
        type: "positive",
        title: { key: "engineCopy.analysis.workout.title" },
        message: {
          key: "engineCopy.analysis.workout.message",
          vars: {
            count: input.completedSessions,
            diff: input.completedSessions - input.previousCompletedSessions,
          },
        },
        evidence: [
          {
            metric: "workout.sessions",
            current: input.completedSessions,
            previous: input.previousCompletedSessions,
            unit: "sessions",
          },
        ],
        createdAt: input.createdAt,
      }),
    );
  }

  if (input.movementTrend === "up" && input.movementQuality !== null) {
    insights.push(
      buildInsight({
        id: "movement-quality-improving",
        category: "movement",
        type: "positive",
        title: { key: "engineCopy.analysis.movement.title" },
        message: {
          key: "engineCopy.analysis.movement.message",
          vars: { quality: Math.round(input.movementQuality) },
        },
        evidence: [
          {
            metric: "movement.quality",
            current: Math.round(input.movementQuality),
            unit: "score",
          },
        ],
        createdAt: input.createdAt,
      }),
    );
  }

  if (input.weightTrend === "down" && input.weightChangeKg !== null) {
    insights.push(
      buildInsight({
        id: "weight-trend-down",
        category: "body",
        type: "neutral",
        title: { key: "engineCopy.analysis.weight.title" },
        message: {
          key: "engineCopy.analysis.weight.message",
          vars: { change: input.weightChangeKg.toFixed(1) },
        },
        evidence: [
          {
            metric: "body.weight_change",
            current: Number(input.weightChangeKg.toFixed(2)),
            unit: "kg",
          },
        ],
        createdAt: input.createdAt,
      }),
    );
  }

  return sortInsights(insights);
}