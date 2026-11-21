import type { CopyDescriptor } from "./copy";

/**
 * Shared analysis contracts for AIVO.
 *
 * The analysis feature is the numerical truth layer of AIVO: every metric,
 * every trend and every state is calculated by deterministic code on the
 * server. These types are the stable surface between the server and the two
 * clients: the clients render what the server calculated and never compute a
 * value of their own.
 *
 * A missing value is always `null`. A value that was never measured must
 * never be reported as `0`, because a zero reads as a measurement.
 */

/** The period an analysis is calculated for. */
export type AnalysisPeriod = "7d" | "30d" | "3m" | "6m" | "1y" | "all";

/**
 * How much a calculated metric can be trusted.
 *
 * The confidence depends on the number of samples, on the completeness of the
 * data and on how recent the measurements are.
 */
export type MetricConfidence = "low" | "medium" | "high";

/**
 * The result of a metric.
 *
 * The shape is the same for every metric of every domain, so a client can
 * render a metric card without knowing which domain it belongs to.
 */
export type MetricResult = {
  /** The identifier of the metric, for example `body.weight`. */
  id: string;
  /** The value, or `null` when the metric could not be calculated. */
  value: number | null;
  /** The unit of the value, for example `kg`. */
  unit: string;
  /** How many measurements the value is based on. */
  sampleCount: number;
  /**
   * The share of the expected days that carry a valid measurement, from 0 to
   * 1.
   */
  dataCompleteness?: number;
  /** How much the value can be trusted. */
  confidence?: MetricConfidence;
  /** The moment the value was calculated. */
  calculatedAt: string;
};

/** The direction of a trend. */
export type TrendDirection = "up" | "down" | "stable" | "insufficient_data";

/** The result of a trend comparison. */
export type TrendResult = {
  direction: TrendDirection;
  /** The absolute difference between the two periods. */
  absoluteChange?: number;
  /** The relative difference between the two periods, in percent. */
  percentageChange?: number;
  /** The average of the current period. */
  currentAverage?: number;
  /** The average of the previous period. */
  previousAverage?: number;
  /** How many measurements the comparison is based on. */
  sampleCount: number;
  confidence: MetricConfidence;
};

/** The domains of the analysis. */
export type AnalysisDomain =
  | "body"
  | "nutrition"
  | "workout"
  | "movement"
  | "recovery"
  | "activity"
  | "goal";

/** The kind of an insight. */
export type InsightType = "positive" | "neutral" | "attention";

/** The evidence an insight is based on. */
export type InsightEvidence = {
  /** The identifier of the metric the evidence comes from. */
  metric: string;
  current?: number;
  previous?: number;
  target?: number;
  unit?: string;
};

/**
 * An insight.
 *
 * An insight describes what the data shows. It never suggests an action: the
 * action is the job of the AI Coach. §67.
 */
export type AnalysisInsight = {
  id: string;
  category: AnalysisDomain;
  type: InsightType;
  /** A short title, described by the server and not written by it. */
  title: CopyDescriptor;
  /** The explanation, described by the server and not written by it. */
  message: CopyDescriptor;
  /** The numbers the insight is based on. */
  evidence: InsightEvidence[];
  /** The priority of the insight. A higher number is more important. */
  priority: number;
  createdAt: string;
};

/**
 * The recovery state of the user.
 *
 * It is a coaching estimate, never a medical assessment.
 */
export type RecoveryState =
  | "ready"
  | "mostly_ready"
  | "moderate_recovery_needed"
  | "recovery_recommended"
  | "insufficient_data";

/** The recovery of one muscle group. */
export type MuscleRecovery = {
  muscleGroup: string;
  state: RecoveryState;
  /** The accumulated load of the group, in arbitrary units. */
  recentLoad: number;
  /** The hours since the last session that trained the group. */
  hoursSinceLastLoad: number | null;
  confidence: MetricConfidence;
};

/** One point of a chart series. */
export type ChartPoint = {
  /** The local date of the point, as `YYYY-MM-DD`. */
  timestamp: string;
  /** The value, or `null` when there is no measurement for the day. */
  value: number | null;
};

/**
 * A series of a chart.
 *
 * The label is the key of the sentence that names the series, never the
 * sentence itself: the chart legend is rendered in the language of the
 * reader.
 */
export type ChartSeries = {
  id: string;
  /** The key of the label of the series in the dictionary. */
  labelKey: string;
  unit: string;
  points: ChartPoint[];
};

/** The kinds of chart AIVO renders. */
export type ChartType = "line" | "bar" | "area" | "stacked-bar";

/**
 * The description of a chart.
 *
 * The API returns the data and the target; the client decides how to draw it.
 */
export type ChartDefinition = {
  type: ChartType;
  series: ChartSeries[];
  /** The target of the metric, when there is one. */
  target?: {
    value: number;
    label?: string;
  };
  /** The bounds of the vertical axis. */
  yDomain?: {
    min?: number;
    max?: number;
  };
};

/** The body analytics of a user. */
export type BodyAnalysis = {
  /** The last known weight, in kilograms. */
  currentWeightKg: number | null;
  /** The first weight of the period, in kilograms. */
  startingWeightKg: number | null;
  /** The weight of the user, in kilograms. */
  targetWeightKg: number | null;
  /** The change of the weight over the period, in kilograms. */
  weightChangeKg: number | null;
  /** The change of the weight over the period, in percent. */
  weightChangePercent: number | null;
  /** The body mass index. */
  bmi: number | null;
  /** The seven day moving average of the weight. */
  weightMovingAverageKg: number | null;
  /** The trend of the weight. */
  weightTrend: TrendResult;
  /** The weight of the period, as a chart series. */
  weightSeries: ChartSeries;
  /** The moving average of the weight, as a chart series. */
  weightMovingAverageSeries: ChartSeries;
  /** How complete the data of the period is, from 0 to 1. */
  dataCompleteness: number;
  /** The number of measurements of the period. */
  sampleCount: number;
  confidence: MetricConfidence;
};

/** The goal analytics of a user. */
export type GoalAnalysis = {
  /** The kind of the goal, when it is known. */
  type: "weight_loss" | "weight_gain" | "maintain" | "unknown";
  /** The progress towards the goal, from 0 to 1. */
  progressPercent: number | null;
  /** The weight the goal started from, in kilograms. */
  startWeightKg: number | null;
  /** The weight the goal aims for, in kilograms. */
  targetWeightKg: number | null;
  /** The current weight, in kilograms. */
  currentWeightKg: number | null;
  confidence: MetricConfidence;
};

/** The nutrition analytics of a user. */
export type NutritionAnalysis = {
  /** The average calories of the days with nutrition data. */
  averageCalories: number | null;
  /** The daily calorie target. */
  targetCalories: number | null;
  /** The average protein of the days with nutrition data, in grams. */
  averageProteinGrams: number | null;
  /** The daily protein target, in grams. */
  targetProteinGrams: number | null;
  /** The average carbohydrates, in grams. */
  averageCarbohydrateGrams: number | null;
  /** The average fat, in grams. */
  averageFatGrams: number | null;
  /** The share of the tracked days that stayed within the calorie range. */
  calorieAdherence: number | null;
  /** The share of the tracked days that reached the protein target. */
  proteinAdherence: number | null;
  /** The number of days with nutrition data in the period. */
  trackedDays: number;
  /** The number of days of the period. */
  expectedDays: number;
  /** The calories of every day of the period. */
  caloriesSeries: ChartSeries;
  /** The protein of every day of the period. */
  proteinSeries: ChartSeries;
  /** The macros of every day of the period. */
  macroSeries: ChartSeries[];
  confidence: MetricConfidence;
  /**
   * The meals of the period that have a photo.
   *
   * The photos are the input of the nutrition of the report, so they are
   * shown next to the numbers. The list is empty for a plan that does not
   * carry the feature, and for a period whose photos were already deleted.
   */
  mealPhotos: AnalysisMealPhoto[];
};

/**
 * A meal of the period that has a photo.
 *
 * The bytes of the photo are never part of the analysis: the client asks the
 * nutrition route for the photo of the meal.
 */
export type AnalysisMealPhoto = {
  /** The id of the meal. */
  mealId: string;
  /** The local date of the meal, as `YYYY-MM-DD`. */
  date: string;
  /** The slot of the day the meal was eaten in. */
  type: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";
  /** The name of the meal, or of its first food. */
  name: string;
  /** The calories of the meal. */
  calories: number;
  /**
   * The nutrition the AI recalculated from the photo, or `null` when the
   * recalculation did not run.
   */
  aiCalories: number | null;
};

/** The workout analytics of a user. */
export type WorkoutAnalysis = {
  /** The number of completed sessions in the period. */
  completedSessions: number;
  /** The number of sessions that were planned in the period. */
  plannedSessions: number | null;
  /** The share of the planned sessions that were completed. */
  completionRate: number | null;
  /** The total training time of the period, in minutes. */
  durationMinutes: number;
  /** The average duration of a session, in minutes. */
  averageDurationMinutes: number | null;
  /** The accumulated load of the period, in arbitrary units. */
  sessionLoad: number;
  /** The number of sessions of every week of the period. */
  weeklyFrequencySeries: ChartSeries;
  /** The load of every day of the period. */
  loadSeries: ChartSeries;
  /** The load of every muscle group of the period. */
  muscleLoad: { muscleGroup: string; load: number }[];
  /** The number of sessions of the previous period. */
  previousCompletedSessions: number | null;
  /** The trend of the number of sessions. */
  frequencyTrend: TrendResult;
  confidence: MetricConfidence;
};

/** The movement analytics of a user. */
export type MovementAnalysis = {
  /** The quality of the movement of the period, from 0 to 100. */
  quality: number | null;
  /** The share of the repetitions that met the completion rule. */
  validRepRate: number | null;
  /** The number of detected repetitions. */
  detectedReps: number;
  /** The number of valid repetitions. */
  validReps: number;
  /** The trend of the movement quality. */
  qualityTrend: TrendResult;
  /** The quality of every session of the period. */
  qualitySeries: ChartSeries;
  /** The number of occurrences of every form issue. */
  formIssues: { ruleId: string; count: number }[];
  /** The trend of every form issue. */
  formIssueTrends: { ruleId: string; direction: TrendDirection }[];
  confidence: MetricConfidence;
};

/** The recovery analytics of a user. */
export type RecoveryAnalysis = {
  /** The state of the recovery of the user. */
  state: RecoveryState;
  /** The recovery of every muscle group. */
  muscles: MuscleRecovery[];
  /** The state of every day of the period. */
  timeline: { date: string; state: RecoveryState }[];
  /** The inputs the estimate could not use. */
  missingInputs: string[];
  confidence: MetricConfidence;
};

/** The overview of the analysis of a user. */
export type AnalysisOverview = {
  period: AnalysisPeriod;
  /** The first day of the period, as `YYYY-MM-DD`. */
  from: string;
  /** The last day of the period, as `YYYY-MM-DD`. */
  to: string;
  body: BodyAnalysis;
  goal: GoalAnalysis;
  nutrition: NutritionAnalysis;
  workout: WorkoutAnalysis;
  movement: MovementAnalysis;
  recovery: RecoveryAnalysis;
  /** The most important insights of the period. */
  insights: AnalysisInsight[];
};

/** The response of `GET /analysis/overview`. */
export type AnalysisOverviewResponse = AnalysisOverview;

/** The response of `GET /analysis/body`. */
export type BodyAnalysisResponse = {
  period: AnalysisPeriod;
  from: string;
  to: string;
  body: BodyAnalysis;
  goal: GoalAnalysis;
};

/** The response of `GET /analysis/nutrition`. */
export type NutritionAnalysisResponse = {
  period: AnalysisPeriod;
  from: string;
  to: string;
  nutrition: NutritionAnalysis;
};

/** The response of `GET /analysis/workouts`. */
export type WorkoutAnalysisResponse = {
  period: AnalysisPeriod;
  from: string;
  to: string;
  workout: WorkoutAnalysis;
};

/** The response of `GET /analysis/movement`. */
export type MovementAnalysisResponse = {
  period: AnalysisPeriod;
  from: string;
  to: string;
  movement: MovementAnalysis;
};

/** The response of `GET /analysis/recovery`. */
export type RecoveryAnalysisResponse = {
  period: AnalysisPeriod;
  from: string;
  to: string;
  recovery: RecoveryAnalysis;
};

/** The response of `GET /analysis/insights`. */
export type InsightListResponse = {
  period: AnalysisPeriod;
  /** The first day of the period, as `YYYY-MM-DD`. */
  from: string;
  /** The last day of the period, as `YYYY-MM-DD`. */
  to: string;
  insights: AnalysisInsight[];
};

/**
 * The response of any `/analysis/<dimension>` endpoint.
 *
 * Every dimension answers with its own domain, so a client reads the union
 * and narrows it with the dimension it asked for.
 */
export type AnalysisDimensionResponse =
  | BodyAnalysisResponse
  | NutritionAnalysisResponse
  | WorkoutAnalysisResponse
  | MovementAnalysisResponse
  | RecoveryAnalysisResponse
  | InsightListResponse;

/**
 * Stable, public analysis error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `ANALYSIS_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type AnalysisErrorCode =
  | "INVALID_REQUEST"
  | "ANALYSIS_NO_DATA"
  | "ANALYSIS_INTERNAL_ERROR";
