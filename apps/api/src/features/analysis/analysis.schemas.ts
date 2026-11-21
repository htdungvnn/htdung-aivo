import { z } from "zod";

import { copyDescriptorSchema } from "@aivo/validation";

/**
 * The schemas of the analysis responses.
 *
 * The schemas live here so the routes and the OpenAPI document describe the
 * same payload, and so a client that generates its types from the document
 * gets the contracts of `packages/types`.
 */

/** The confidence of a calculated metric. */
export const metricConfidenceSchema = z.enum(["low", "medium", "high"]);

/** The direction of a trend. */
export const trendDirectionSchema = z.enum([
  "up",
  "down",
  "stable",
  "insufficient_data",
]);

/** The state of the recovery. */
export const recoveryStateSchema = z.enum([
  "ready",
  "mostly_ready",
  "moderate_recovery_needed",
  "recovery_recommended",
  "insufficient_data",
]);

/** The domain of an insight. */
export const analysisDomainSchema = z.enum([
  "body",
  "nutrition",
  "workout",
  "movement",
  "recovery",
  "activity",
  "goal",
]);

/** The result of a trend comparison. */
export const trendResultSchema = z.object({
  direction: trendDirectionSchema,
  absoluteChange: z.number().optional(),
  percentageChange: z.number().optional(),
  currentAverage: z.number().optional(),
  previousAverage: z.number().optional(),
  sampleCount: z.number().int().min(0),
  confidence: metricConfidenceSchema,
});

/** One point of a chart series. */
export const chartPointSchema = z.object({
  timestamp: z.string(),
  value: z.number().nullable(),
});

/** A series of a chart. */
export const chartSeriesSchema = z.object({
  id: z.string(),
  labelKey: z.string(),
  unit: z.string(),
  points: z.array(chartPointSchema),
});

/** The body analytics. */
export const bodyAnalysisSchema = z.object({
  currentWeightKg: z.number().nullable(),
  startingWeightKg: z.number().nullable(),
  targetWeightKg: z.number().nullable(),
  weightChangeKg: z.number().nullable(),
  weightChangePercent: z.number().nullable(),
  bmi: z.number().nullable(),
  weightMovingAverageKg: z.number().nullable(),
  weightTrend: trendResultSchema,
  weightSeries: chartSeriesSchema,
  weightMovingAverageSeries: chartSeriesSchema,
  dataCompleteness: z.number().min(0).max(1),
  sampleCount: z.number().int().min(0),
  confidence: metricConfidenceSchema,
});

/** The goal analytics. */
export const goalAnalysisSchema = z.object({
  type: z.enum(["weight_loss", "weight_gain", "maintain", "unknown"]),
  progressPercent: z.number().nullable(),
  startWeightKg: z.number().nullable(),
  targetWeightKg: z.number().nullable(),
  currentWeightKg: z.number().nullable(),
  confidence: metricConfidenceSchema,
});

/** The nutrition analytics. */
export const nutritionAnalysisSchema = z.object({
  averageCalories: z.number().nullable(),
  targetCalories: z.number().nullable(),
  averageProteinGrams: z.number().nullable(),
  targetProteinGrams: z.number().nullable(),
  averageCarbohydrateGrams: z.number().nullable(),
  averageFatGrams: z.number().nullable(),
  calorieAdherence: z.number().nullable(),
  proteinAdherence: z.number().nullable(),
  trackedDays: z.number().int().min(0),
  expectedDays: z.number().int().min(0),
  caloriesSeries: chartSeriesSchema,
  proteinSeries: chartSeriesSchema,
  macroSeries: z.array(chartSeriesSchema),
  confidence: metricConfidenceSchema,
});

/** The workout analytics. */
export const workoutAnalysisSchema = z.object({
  completedSessions: z.number().int().min(0),
  plannedSessions: z.number().nullable(),
  completionRate: z.number().nullable(),
  durationMinutes: z.number().min(0),
  averageDurationMinutes: z.number().nullable(),
  sessionLoad: z.number().min(0),
  weeklyFrequencySeries: chartSeriesSchema,
  loadSeries: chartSeriesSchema,
  muscleLoad: z.array(
    z.object({ muscleGroup: z.string(), load: z.number().min(0) }),
  ),
  previousCompletedSessions: z.number().nullable(),
  frequencyTrend: trendResultSchema,
  confidence: metricConfidenceSchema,
});

/** The movement analytics. */
export const movementAnalysisSchema = z.object({
  quality: z.number().nullable(),
  validRepRate: z.number().nullable(),
  detectedReps: z.number().int().min(0),
  validReps: z.number().int().min(0),
  qualityTrend: trendResultSchema,
  qualitySeries: chartSeriesSchema,
  formIssues: z.array(
    z.object({ ruleId: z.string(), count: z.number().int().min(0) }),
  ),
  formIssueTrends: z.array(
    z.object({ ruleId: z.string(), direction: trendDirectionSchema }),
  ),
  confidence: metricConfidenceSchema,
});

/** The recovery analytics. */
export const recoveryAnalysisSchema = z.object({
  state: recoveryStateSchema,
  muscles: z.array(
    z.object({
      muscleGroup: z.string(),
      state: recoveryStateSchema,
      recentLoad: z.number().min(0),
      hoursSinceLastLoad: z.number().min(0).nullable(),
      confidence: metricConfidenceSchema,
    }),
  ),
  timeline: z.array(
    z.object({ date: z.string(), state: recoveryStateSchema }),
  ),
  missingInputs: z.array(z.string()),
  confidence: metricConfidenceSchema,
});

/** An insight. */
export const analysisInsightSchema = z.object({
  id: z.string(),
  category: analysisDomainSchema,
  type: z.enum(["positive", "neutral", "attention"]),
  title: copyDescriptorSchema,
  message: copyDescriptorSchema,
  evidence: z.array(
    z.object({
      metric: z.string(),
      current: z.number().optional(),
      previous: z.number().optional(),
      target: z.number().optional(),
      unit: z.string().optional(),
    }),
  ),
  priority: z.number(),
  createdAt: z.string(),
});

/** The overview of the analysis. */
export const analysisOverviewSchema = z.object({
  period: z.enum(["7d", "30d", "3m", "6m", "1y", "all"]),
  from: z.string(),
  to: z.string(),
  body: bodyAnalysisSchema,
  goal: goalAnalysisSchema,
  nutrition: nutritionAnalysisSchema,
  workout: workoutAnalysisSchema,
  movement: movementAnalysisSchema,
  recovery: recoveryAnalysisSchema,
  insights: z.array(analysisInsightSchema),
});

/** The response of `GET /analysis/overview`. */
export const analysisOverviewResponseSchema = analysisOverviewSchema;

/** The response of `GET /analysis/body`. */
export const bodyAnalysisResponseSchema = z.object({
  period: z.enum(["7d", "30d", "3m", "6m", "1y", "all"]),
  from: z.string(),
  to: z.string(),
  body: bodyAnalysisSchema,
  goal: goalAnalysisSchema,
});

/** The response of `GET /analysis/nutrition`. */
export const nutritionAnalysisResponseSchema = z.object({
  period: z.enum(["7d", "30d", "3m", "6m", "1y", "all"]),
  from: z.string(),
  to: z.string(),
  nutrition: nutritionAnalysisSchema,
});

/** The response of `GET /analysis/workouts`. */
export const workoutAnalysisResponseSchema = z.object({
  period: z.enum(["7d", "30d", "3m", "6m", "1y", "all"]),
  from: z.string(),
  to: z.string(),
  workout: workoutAnalysisSchema,
});

/** The response of `GET /analysis/movement`. */
export const movementAnalysisResponseSchema = z.object({
  period: z.enum(["7d", "30d", "3m", "6m", "1y", "all"]),
  from: z.string(),
  to: z.string(),
  movement: movementAnalysisSchema,
});

/** The response of `GET /analysis/recovery`. */
export const recoveryAnalysisResponseSchema = z.object({
  period: z.enum(["7d", "30d", "3m", "6m", "1y", "all"]),
  from: z.string(),
  to: z.string(),
  recovery: recoveryAnalysisSchema,
});

/** The response of `GET /analysis/insights`. */
export const insightListResponseSchema = z.object({
  period: z.enum(["7d", "30d", "3m", "6m", "1y", "all"]),
  from: z.string(),
  to: z.string(),
  insights: z.array(analysisInsightSchema),
});
