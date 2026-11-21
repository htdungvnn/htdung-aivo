import { z } from "zod";

import type {
  WeeklyActivitySummary,
  WeeklyBodySummary,
  WeeklyFocusTarget,
  WeeklyGoalSummary,
  WeeklyHighlight,
  WeeklyImprovementArea,
  WeeklyInsight,
  WeeklyLoadSummary,
  WeeklyMetric,
  WeeklyMissionSummary,
  WeeklyNutritionSummary,
  WeeklyProgression,
  WeeklyRecoverySummary,
  WeeklyReport,
  WeeklyReportContent,
  WeeklyReportListItem,
  WeeklyReportPreferences,
  WeeklyScore,
  WeeklyWorkoutSummary,
} from "@aivo/types";
import { analysisMealPhotoSchema, copyDescriptorSchema } from "@aivo/validation";

/**
 * The schemas of the responses of the weekly report.
 *
 * The API documents its responses with these schemas, and the clients can use
 * the same schemas to read an answer. A schema is declared against its shared
 * type, so a shape that drifts from the type is a compile error rather than a
 * wrong document.
 */

/** The schema of a metric of the report. */
export const weeklyMetricSchema: z.ZodType<WeeklyMetric> = z.object({
  id: z.string(),
  value: z.number().nullable(),
  unit: z.string(),
  state: z.enum(["VALUE", "NO_DATA", "NOT_APPLICABLE"]),
  target: z.number().nullable(),
  comparison: z
    .object({
      previous: z.number(),
      absoluteChange: z.number(),
      percentageChange: z.number().nullable(),
      direction: z.enum(["up", "down", "stable"]),
    })
    .nullable(),
});

/** The schema of the goal of the user. */
export const weeklyGoalSchema: z.ZodType<WeeklyGoalSummary> = z.object({
  type: z.enum(["weight_loss", "weight_gain", "maintain", "unknown"]),
  startWeightKg: z.number().nullable(),
  currentWeightKg: z.number().nullable(),
  targetWeightKg: z.number().nullable(),
  progressPercent: z.number().nullable(),
  weekStartWeightKg: z.number().nullable(),
  weekAverageWeightKg: z.number().nullable(),
  previousWeekAverageWeightKg: z.number().nullable(),
});

/** The schema of one progression of the week. */
export const weeklyProgressionSchema: z.ZodType<WeeklyProgression> = z.object({
  exerciseId: z.string(),
  sets: z.number(),
  reps: z.number().nullable(),
  holdSeconds: z.number().nullable(),
  decision: z.enum(["PROGRESSED", "HELD", "REDUCED", "DELOADED"]),
  achievedDifficulty: z.number(),
});

/** The schema of the load of the week. */
export const weeklyLoadSchema: z.ZodType<WeeklyLoadSummary> = z.object({
  acuteLoad: z.number(),
  chronicLoad: z.number(),
  acwr: z.number().nullable(),
  acwrState: z.enum(["DETRAINING", "SWEET_SPOT", "CAUTION", "HIGH_RISK"]),
  monotony: z.number().nullable(),
  strain: z.number().nullable(),
});

/** The schema of the training of the week. */
export const weeklyWorkoutSchema: z.ZodType<WeeklyWorkoutSummary> = z.object({
  completedSessions: z.number(),
  plannedSessions: z.number().nullable(),
  completionRate: z.number().nullable(),
  durationMinutes: z.number(),
  averageDurationMinutes: z.number().nullable(),
  trainingLoad: z.number(),
  topMuscleGroups: z.array(
    z.object({ muscleGroup: z.string(), load: z.number() }),
  ),
  missedSessions: z.number().nullable(),
  progression: z.array(weeklyProgressionSchema),
  load: weeklyLoadSchema.nullable(),
});

/** The schema of the nutrition of the week. */
export const weeklyNutritionSchema: z.ZodType<WeeklyNutritionSummary> =
  z.object({
    averageCalories: z.number().nullable(),
    targetCalories: z.number().nullable(),
    averageProteinGrams: z.number().nullable(),
    targetProteinGrams: z.number().nullable(),
    loggedDays: z.number(),
    expectedDays: z.number(),
    daysWithinCalorieTarget: z.number().nullable(),
    daysReachingProteinTarget: z.number().nullable(),
    calorieAdherence: z.number().nullable(),
    proteinAdherence: z.number().nullable(),
    mealPhotos: z.array(analysisMealPhotoSchema),
  });

/** The schema of the missions of the week. */
export const weeklyMissionsSchema: z.ZodType<WeeklyMissionSummary> = z.object({
  completedMissions: z.number(),
  totalMissions: z.number(),
  completionRate: z.number().nullable(),
  perfectDays: z.number(),
  earnedXp: z.number(),
  previousEarnedXp: z.number().nullable(),
  currentStreak: z.number(),
  longestStreak: z.number(),
});

/** The schema of the activity of the week. */
export const weeklyActivitySchema: z.ZodType<WeeklyActivitySummary> =
  z.object({
    tracked: z.boolean(),
    steps: z.number().nullable(),
    averageDailySteps: z.number().nullable(),
    dailyStepTarget: z.number().nullable(),
    activeMinutes: z.number().nullable(),
    activeCalories: z.number().nullable(),
  });

/** The schema of the recovery of the week. */
export const weeklyRecoverySchema: z.ZodType<WeeklyRecoverySummary> =
  z.object({
    state: z.enum([
      "ready",
      "mostly_ready",
      "moderate_recovery_needed",
      "recovery_recommended",
      "insufficient_data",
    ]),
    averageSleepMinutes: z.number().nullable(),
    sleepTargetMinutes: z.number().nullable(),
    restDays: z.number(),
    missingInputs: z.array(z.string()),
  });

/** The schema of the body metrics of the week. */
export const weeklyBodySchema: z.ZodType<WeeklyBodySummary> = z.object({
  sampleCount: z.number(),
  dataCompleteness: z.number(),
  averageBodyFatPercent: z.number().nullable(),
  averageWaistCm: z.number().nullable(),
});

/** The schema of one insight of the report. */
export const weeklyInsightSchema: z.ZodType<WeeklyInsight> = z.object({
  kind: z.enum([
    "TRAINING",
    "NUTRITION",
    "RECOVERY",
    "ACTIVITY",
    "BODY",
    "GOAL",
    "MISSIONS",
  ]),
  priority: z.number(),
  title: copyDescriptorSchema,
  message: copyDescriptorSchema,
  evidence: z.array(
    z.object({
      metric: z.string(),
      current: z.number().nullable(),
      previous: z.number().nullable(),
      target: z.number().nullable(),
      unit: z.string().nullable(),
    }),
  ),
});

/** The schema of the achievement of the week. */
export const weeklyHighlightSchema: z.ZodType<WeeklyHighlight> = z.object({
  kind: z.enum([
    "PERSONAL_RECORD",
    "STREAK",
    "ALL_WORKOUTS",
    "NUTRITION",
    "STEPS",
    "PERFECT_DAYS",
    "WORKOUTS",
  ]),
  message: copyDescriptorSchema,
});

/** The schema of the improvement area of the week. */
export const weeklyImprovementSchema: z.ZodType<WeeklyImprovementArea> =
  z.object({
    kind: z.enum([
      "NUTRITION",
      "TRAINING",
      "RECOVERY",
      "ACTIVITY",
      "MISSIONS",
    ]),
    title: copyDescriptorSchema,
    message: copyDescriptorSchema,
    suggestion: copyDescriptorSchema,
    gap: z.number().nullable(),
    unit: z.string().nullable(),
  });

/** The schema of a target of the next week. */
export const weeklyFocusTargetSchema: z.ZodType<WeeklyFocusTarget> = z.object({
  kind: z.enum([
    "WORKOUT",
    "PROTEIN",
    "CALORIES",
    "SLEEP",
    "MISSIONS",
    "ACTIVITY",
  ]),
  target: z.number(),
  unit: z.string(),
  days: z.number().nullable(),
});

/** The schema of the consistency score of the week. */
export const weeklyScoreSchema: z.ZodType<WeeklyScore> = z.object({
  score: z.number().nullable(),
  components: z.array(
    z.object({
      id: z.enum([
        "workout",
        "nutrition",
        "missions",
        "recovery",
        "activity",
      ]),
      value: z.number().nullable(),
      weight: z.number(),
    }),
  ),
});

/** The schema of the content of the report. */
export const weeklyReportContentSchema: z.ZodType<WeeklyReportContent> =
  z.object({
    headline: copyDescriptorSchema,
    summary: z.array(copyDescriptorSchema),
    insights: z.array(weeklyInsightSchema),
    highlight: weeklyHighlightSchema.nullable(),
    improvementArea: weeklyImprovementSchema.nullable(),
    nextWeekFocus: z.array(weeklyFocusTargetSchema),
  });

/** The schema of a weekly report. */
export const weeklyReportSchema: z.ZodType<WeeklyReport> = z.object({
  id: z.string(),
  userId: z.string(),
  periodStart: z.string(),
  periodEnd: z.string(),
  timezone: z.string(),
  depth: z.enum(["BASIC", "FULL"]),
  status: z.enum(["PENDING", "GENERATING", "GENERATED", "FAILED"]),
  emailStatus: z.enum([
    "NOT_SCHEDULED",
    "QUEUED",
    "SENDING",
    "SENT",
    "FAILED",
    "BOUNCED",
  ]),
  overview: z.array(weeklyMetricSchema),
  goal: weeklyGoalSchema,
  workout: weeklyWorkoutSchema,
  nutrition: weeklyNutritionSchema,
  activity: weeklyActivitySchema,
  recovery: weeklyRecoverySchema,
  missions: weeklyMissionsSchema,
  body: weeklyBodySchema,
  trends: z.array(weeklyMetricSchema),
  content: weeklyReportContentSchema,
  score: weeklyScoreSchema,
  isFirstReport: z.boolean(),
  generatedAt: z.string().nullable(),
  aiGeneratedAt: z.string().nullable(),
  emailedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** The schema of one entry of the history of the reports. */
export const weeklyReportListItemSchema: z.ZodType<WeeklyReportListItem> =
  z.object({
    id: z.string(),
    periodStart: z.string(),
    periodEnd: z.string(),
    headline: copyDescriptorSchema,
    completionRate: z.number().nullable(),
    score: z.number().nullable(),
    generatedAt: z.string().nullable(),
  });

/** The response of `GET /reports`. */
export const weeklyReportListResponseSchema = z.object({
  reports: z.array(weeklyReportListItemSchema),
});

/** The response of `GET /reports/latest`. */
export const weeklyReportLatestResponseSchema = z.object({
  report: weeklyReportSchema.nullable(),
});

/** The response of `GET /reports/:id`. */
export const weeklyReportDetailResponseSchema = z.object({
  report: weeklyReportSchema,
});

/** The schema of the preferences of the weekly report. */
export const weeklyReportPreferencesSchema: z.ZodType<WeeklyReportPreferences> =
  z.object({
    enabled: z.boolean(),
    deliveryDay: z.number().int().min(0).max(6),
    deliveryHour: z.number().int().min(0).max(23),
    timezone: z.string(),
    detailLevel: z.enum(["FULL", "SUMMARY", "MINIMAL"]),
    emailEnabled: z.boolean(),
  });

/** The response of `GET /reports/preferences`. */
export const weeklyReportPreferencesResponseSchema = z.object({
  preferences: weeklyReportPreferencesSchema,
});
