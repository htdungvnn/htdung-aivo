import { z } from "zod";

import { copyDescriptorSchema } from "@aivo/validation";

/**
 * The schemas of the dashboard responses.
 *
 * The schemas live here so the routes and the OpenAPI document describe the
 * same payload, and so a client that generates its types from the document
 * gets the contracts of `packages/types`.
 */

/** The state of the whole dashboard. */
export const dashboardStateSchema = z.enum([
  "loading",
  "ready",
  "partial",
  "empty",
  "error",
]);

/** The state of one widget of the dashboard. */
export const dashboardWidgetStateSchema = z.enum([
  "loading",
  "ready",
  "empty",
  "insufficient_data",
  "error",
]);

/** The widgets of the dashboard. */
export const dashboardWidgetIdSchema = z.enum([
  "brief",
  "activity",
  "calories",
  "workout",
  "nutrition",
  "goal",
  "body",
  "insights",
  "recommendations",
  "score",
]);

/** The confidence of a calculated metric. */
export const dashboardConfidenceSchema = z.enum(["low", "medium", "high"]);

/** The direction of a trend. */
export const dashboardTrendSchema = z.enum([
  "up",
  "down",
  "stable",
  "insufficient_data",
]);

/** The state of the recovery. */
export const dashboardRecoveryStateSchema = z.enum([
  "ready",
  "mostly_ready",
  "moderate_recovery_needed",
  "recovery_recommended",
  "insufficient_data",
]);

/** One point of a chart series. */
export const dashboardChartPointSchema = z.object({
  timestamp: z.string(),
  value: z.number().nullable(),
});

/** A series of a chart. */
export const dashboardChartSeriesSchema = z.object({
  id: z.string(),
  labelKey: z.string(),
  unit: z.string(),
  points: z.array(dashboardChartPointSchema),
});

/** A comparison against a previous period. */
export const dashboardComparisonSchema = z.object({
  current: z.number(),
  previous: z.number(),
  absoluteChange: z.number(),
  percentageChange: z.number().nullable(),
  direction: dashboardTrendSchema,
  against: z.enum(["yesterday", "previous_period"]),
});

/** One macro of the nutrition. */
export const dashboardMacroSchema = z.object({
  id: z.enum(["protein", "carbohydrates", "fat"]),
  consumed: z.number().nullable(),
  target: z.number().nullable(),
  progress: z.number().nullable(),
});

/** The activity card of the day. */
export const dashboardActivityCardSchema = z.object({
  state: dashboardWidgetStateSchema,
  steps: z.number().nullable(),
  stepGoal: z.number().nullable(),
  stepsTracked: z.boolean(),
  progress: z.number().nullable(),
  comparison: dashboardComparisonSchema.nullable(),
});

/** The calories card of the day. */
export const dashboardCaloriesCardSchema = z.object({
  state: dashboardWidgetStateSchema,
  consumedCalories: z.number().nullable(),
  calorieTarget: z.number().nullable(),
  remainingCalories: z.number().nullable(),
  progress: z.number().nullable(),
  comparison: dashboardComparisonSchema.nullable(),
});

/** The workout card of the day. */
export const dashboardWorkoutCardSchema = z.object({
  state: dashboardWidgetStateSchema,
  minutes: z.number().nullable(),
  sessions: z.number().nullable(),
  plannedSessions: z.number().nullable(),
  progress: z.number().nullable(),
  comparison: dashboardComparisonSchema.nullable(),
});

/** The nutrition card of the day. */
export const dashboardNutritionCardSchema = z.object({
  state: dashboardWidgetStateSchema,
  progress: z.number().nullable(),
  macros: z.array(dashboardMacroSchema),
});

/** The four cards that describe today. */
export const dashboardTodaySchema = z.object({
  activity: dashboardActivityCardSchema,
  calories: dashboardCaloriesCardSchema,
  workout: dashboardWorkoutCardSchema,
  nutrition: dashboardNutritionCardSchema,
});

/** The progress towards the goal. */
export const dashboardGoalSchema = z.object({
  type: z.enum(["weight_loss", "weight_gain", "maintain", "unknown"]),
  progressPercent: z.number().nullable(),
  startWeightKg: z.number().nullable(),
  currentWeightKg: z.number().nullable(),
  targetWeightKg: z.number().nullable(),
  confidence: dashboardConfidenceSchema,
});

/** The body progress of the user. */
export const dashboardBodySchema = z.object({
  metric: z.enum(["weight", "bmi"]),
  availableMetrics: z.array(z.enum(["weight", "bmi"])),
  currentValue: z.number().nullable(),
  unit: z.string(),
  change: z.number().nullable(),
  changePercent: z.number().nullable(),
  trend: dashboardTrendSchema,
  series: dashboardChartSeriesSchema,
  movingAverageSeries: dashboardChartSeriesSchema,
  sampleCount: z.number().int().min(0),
  dataCompleteness: z.number().min(0).max(1),
  confidence: dashboardConfidenceSchema,
});

/** The activity of the user over the period. */
export const dashboardActivitySchema = z.object({
  stepGoal: z.number().nullable(),
  stepsToday: z.number().nullable(),
  stepsTracked: z.boolean(),
  sessionsSeries: dashboardChartSeriesSchema,
  sessionsToday: z.number().int().min(0),
  previousSessions: z.number().nullable(),
  sessionsTrend: dashboardTrendSchema,
});

/** The training of the user over the period. */
export const dashboardWorkoutSchema = z.object({
  sessionsThisWeek: z.number().int().min(0),
  minutesThisWeek: z.number().min(0),
  plannedSessionsThisWeek: z.number().nullable(),
  completionRate: z.number().nullable(),
  previousSessionsThisWeek: z.number().nullable(),
  goalMet: z.boolean().nullable(),
  frequencySeries: dashboardChartSeriesSchema,
  durationSeries: dashboardChartSeriesSchema,
  confidence: dashboardConfidenceSchema,
});

/** The nutrition of the user over the period. */
export const dashboardNutritionSchema = z.object({
  consumedCalories: z.number().nullable(),
  calorieTarget: z.number().nullable(),
  remainingCalories: z.number().nullable(),
  macros: z.array(dashboardMacroSchema),
  caloriesSeries: dashboardChartSeriesSchema,
  proteinSeries: dashboardChartSeriesSchema,
  calorieAdherence: z.number().nullable(),
  proteinAdherence: z.number().nullable(),
  trackedDays: z.number().int().min(0),
  expectedDays: z.number().int().min(0),
  confidence: dashboardConfidenceSchema,
});

/** The numbers a statement of the brief is based on. */
export const dashboardBriefValuesSchema = z.object({
  current: z.number().nullable().optional(),
  previous: z.number().nullable().optional(),
  target: z.number().nullable().optional(),
  unit: z.string().nullable().optional(),
});

/** One statement of the daily brief. */
export const dashboardBriefItemSchema = z.object({
  kind: z.enum([
    "workout_consistency_up",
    "workout_consistency_down",
    "protein_below_target",
    "calorie_drift",
    "weight_towards_goal",
    "recovery_recommended",
    "nothing_logged",
  ]),
  values: dashboardBriefValuesSchema,
});

/** A recommended next action. */
export const dashboardRecommendationSchema = z.object({
  id: z.string(),
  kind: z.enum([
    "start_workout",
    "log_meal",
    "add_protein",
    "ask_coach",
    "review_analysis",
  ]),
  route: z.enum(["coach", "nutrition", "analysis"]),
  values: dashboardBriefValuesSchema,
});

/**
 * The single thing the user should do next.
 *
 * The action is `null` when the day carries no plan at all.
 */
export const dashboardNextActionSchema = z.object({
  kind: z.enum([
    "complete_mission",
    "start_workout",
    "log_meal",
    "add_protein",
    "log_weight",
    "ask_coach",
    "day_complete",
  ]),
  href: z.string(),
  values: dashboardBriefValuesSchema,
  targetId: z.string().nullable(),
});

/** The AIVO daily score. */
export const dashboardScoreSchema = z.object({
  score: z.number().nullable(),
  components: z.array(
    z.object({
      id: z.enum(["activity", "workout", "nutrition", "consistency"]),
      value: z.number().nullable(),
    }),
  ),
  state: z.enum(["ready", "insufficient_data"]),
});

/** An insight of the analysis. */
export const dashboardInsightSchema = z.object({
  id: z.string(),
  category: z.enum([
    "body",
    "nutrition",
    "workout",
    "movement",
    "recovery",
    "activity",
    "goal",
  ]),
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

/** The response of `GET /dashboard`. */
export const dashboardResponseSchema = z.object({
  date: z.string(),
  period: z.enum(["7d", "30d", "3m", "1y"]),
  from: z.string(),
  to: z.string(),
  state: dashboardStateSchema,
  widgets: z.record(dashboardWidgetIdSchema, dashboardWidgetStateSchema),
  today: dashboardTodaySchema,
  goal: dashboardGoalSchema,
  body: dashboardBodySchema,
  activity: dashboardActivitySchema,
  workout: dashboardWorkoutSchema,
  nutrition: dashboardNutritionSchema,
  brief: z.array(dashboardBriefItemSchema),
  insights: z.array(dashboardInsightSchema),
  recommendations: z.array(dashboardRecommendationSchema),
  nextAction: dashboardNextActionSchema.nullable(),
  score: dashboardScoreSchema,
  recoveryState: dashboardRecoveryStateSchema,
  updatedAt: z.string(),
});
