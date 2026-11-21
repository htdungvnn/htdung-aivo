/**
 * Shared weekly report contracts for AIVO.
 *
 * The weekly report is the summary of a week of the user. Every number of
 * the report is calculated by deterministic code on the server: the API owns
 * the authoritative state and the clients only render what the API returns.
 *
 * A missing value is never a zero. Every metric carries a state, so a client
 * can tell a real zero from a value that was never recorded.
 */

import type { AnalysisMealPhoto } from "./analysis";
import type { CopyDescriptor } from "./copy";

/** The lifecycle of a weekly report. */
export type WeeklyReportStatus =
  | "PENDING"
  | "GENERATING"
  | "GENERATED"
  | "FAILED";

/** The lifecycle of the delivery of the report. */
export type WeeklyReportEmailStatus =
  | "NOT_SCHEDULED"
  | "QUEUED"
  | "SENDING"
  | "SENT"
  | "FAILED"
  | "BOUNCED";

/**
 * How much of the report the email carries.
 *
 * The email of a wellness report is often read on a lock screen, so the user
 * chooses how much of their own data the email exposes.
 */
export type WeeklyReportDetailLevel = "FULL" | "SUMMARY" | "MINIMAL";

/**
 * How deep a weekly report is.
 *
 * The depth is the depth of the **report itself**, and it is not the detail
 * level of the email: the email says how much of the report travels by mail,
 * and the depth says how much the report holds.
 *
 * The depth is resolved from the entitlements of the user:
 *
 * - `BASIC` — the streak, the sessions and the calories. The Free plan keeps
 *   a weekly report, so a user is never left without the summary of a week.
 * - `FULL` — the basic report plus the progression, the load of the week and
 *   the variety. These are the numbers a paid plan adds.
 */
export type WeeklyReportDepth = "BASIC" | "FULL";

/**
 * The state of a metric of the report.
 *
 * `NO_DATA` means the user never recorded the value. It is never a zero, and
 * it is never hidden: the report shows the metric as missing.
 */
export type WeeklyMetricState = "VALUE" | "NO_DATA" | "NOT_APPLICABLE";

/**
 * The state of the comparison of a metric with the previous week.
 *
 * `NO_BASELINE` means the previous report does not exist yet, so no
 * comparison can be shown at all.
 */
export type WeeklyTrendState =
  | "up"
  | "down"
  | "stable"
  | "no_baseline"
  | "insufficient_data";

/** The sections a weekly report is made of. */
export type WeeklyReportSection =
  | "OVERVIEW"
  | "GOAL"
  | "TRAINING"
  | "NUTRITION"
  | "ACTIVITY"
  | "RECOVERY"
  | "MISSIONS"
  | "ACHIEVEMENTS"
  | "INSIGHTS"
  | "NEXT_WEEK";

/** The kinds of an insight of the report. */
export type WeeklyInsightKind =
  | "TRAINING"
  | "NUTRITION"
  | "RECOVERY"
  | "ACTIVITY"
  | "BODY"
  | "GOAL"
  | "MISSIONS";

/** The kinds of an achievement of the report. */
export type WeeklyHighlightKind =
  | "PERSONAL_RECORD"
  | "STREAK"
  | "ALL_WORKOUTS"
  | "NUTRITION"
  | "STEPS"
  | "PERFECT_DAYS"
  | "WORKOUTS";

/** The kinds of an improvement area of the report. */
export type WeeklyImprovementKind =
  | "NUTRITION"
  | "TRAINING"
  | "RECOVERY"
  | "ACTIVITY"
  | "MISSIONS";

/** The kinds of a target of the next week. */
export type WeeklyFocusKind =
  | "WORKOUT"
  | "PROTEIN"
  | "CALORIES"
  | "SLEEP"
  | "MISSIONS"
  | "ACTIVITY";

/** One metric of the report. */
export type WeeklyMetric = {
  /** The identifier of the metric, for example `workout.sessions`. */
  id: string;
  /** The value, or `null` when the metric was never recorded. */
  value: number | null;
  /** The unit of the value, for example `kg`. */
  unit: string;
  /** The state of the metric. */
  state: WeeklyMetricState;
  /** The target of the metric, when there is one. */
  target: number | null;
  /** The comparison with the previous week, when there is one. */
  comparison: WeeklyComparison | null;
};

/** The comparison of a metric with the equivalent period before it. */
export type WeeklyComparison = {
  /** The value of the previous week. */
  previous: number;
  /** The difference between the two weeks. */
  absoluteChange: number;
  /** The difference in percent, when the previous value was not zero. */
  percentageChange: number | null;
  /** The direction of the change. */
  direction: "up" | "down" | "stable";
};

/**
 * The progression of one exercise of the week.
 *
 * The progression is what the engine decided for the next week: one more
 * repetition, the same load, or ten percent less.
 */
export type WeeklyProgression = {
  /** The exercise the progression is about. */
  exerciseId: string;
  /** The number of sets the next week asks for. */
  sets: number;
  /** The number of repetitions the next week asks for. */
  reps: number | null;
  /** The seconds of a hold the next week asks for. */
  holdSeconds: number | null;
  /** What the engine decided. */
  decision: "PROGRESSED" | "HELD" | "REDUCED" | "DELOADED";
  /** The difficulty the user actually reached. */
  achievedDifficulty: number;
};

/**
 * The load of the week, seen through the workload ratio.
 *
 * The ratio is `null` when the user has less than 28 days of history: the
 * ratio would move with a single session, so it stays missing.
 */
export type WeeklyLoadSummary = {
  /** The load of the last 7 days. */
  acuteLoad: number;
  /** The average daily load of the last 28 days. */
  chronicLoad: number;
  /** The acute to chronic workload ratio. */
  acwr: number | null;
  /** The state of the ratio. */
  acwrState: "DETRAINING" | "SWEET_SPOT" | "CAUTION" | "HIGH_RISK";
  /** The monotony of the daily load of the last 7 days. */
  monotony: number | null;
  /** The strain of the last 7 days. */
  strain: number | null;
};

/** The training of the week. */
export type WeeklyWorkoutSummary = {
  /** The number of sessions that were completed. */
  completedSessions: number;
  /** The number of sessions that were planned. */
  plannedSessions: number | null;
  /** The share of the planned sessions that were completed. */
  completionRate: number | null;
  /** The total training time of the week, in minutes. */
  durationMinutes: number;
  /** The average length of a session, in minutes. */
  averageDurationMinutes: number | null;
  /** The accumulated load of the week, in arbitrary units. */
  trainingLoad: number;
  /** The muscle groups the week trained the most. */
  topMuscleGroups: { muscleGroup: string; load: number }[];
  /** The sessions that were planned and never completed. */
  missedSessions: number | null;
  /**
   * The progression of the exercises of the week.
   *
   * The list is empty for a `BASIC` report and for a week without a session:
   * the progression is one of the numbers a paid plan adds.
   */
  progression: WeeklyProgression[];
  /**
   * The load of the week, seen through the workload ratio.
   *
   * The summary is `null` for a `BASIC` report and for a user without 28 days
   * of history.
   */
  load: WeeklyLoadSummary | null;
};

/** The nutrition of the week. */
export type WeeklyNutritionSummary = {
  /** The average calories of the days that carry data. */
  averageCalories: number | null;
  /** The daily calorie target. */
  targetCalories: number | null;
  /** The average protein of the days that carry data, in grams. */
  averageProteinGrams: number | null;
  /** The daily protein target, in grams. */
  targetProteinGrams: number | null;
  /** The number of days that carry nutrition data. */
  loggedDays: number;
  /** The number of days of the week. */
  expectedDays: number;
  /** The number of days that stayed inside the calorie band. */
  daysWithinCalorieTarget: number | null;
  /** The number of days that reached the protein target. */
  daysReachingProteinTarget: number | null;
  /** The share of the tracked days that stayed inside the calorie band. */
  calorieAdherence: number | null;
  /** The share of the tracked days that reached the protein target. */
  proteinAdherence: number | null;
  /**
   * The meals of the week that have a photo.
   *
   * The photos are the input of the nutrition of the report, so they are
   * shown next to the numbers. The list is empty for a plan that does not
   * carry the feature, and for a week whose photos were already deleted.
   */
  mealPhotos: AnalysisMealPhoto[];
};

/** The missions and the streak of the week. */
export type WeeklyMissionSummary = {
  /** The number of missions that were completed. */
  completedMissions: number;
  /** The number of missions the week offered. */
  totalMissions: number;
  /** The share of the missions that were completed. */
  completionRate: number | null;
  /** The number of perfect days of the week. */
  perfectDays: number;
  /** The XP the week earned. */
  earnedXp: number;
  /** The XP of the week before. */
  previousEarnedXp: number | null;
  /** The current streak, in days. */
  currentStreak: number;
  /** The longest streak of the user, in days. */
  longestStreak: number;
};

/** The activity of the week. */
export type WeeklyActivitySummary = {
  /** True when a source of activity is connected. */
  tracked: boolean;
  /** The number of steps of the week. */
  steps: number | null;
  /** The average number of steps of a day. */
  averageDailySteps: number | null;
  /** The daily step target. */
  dailyStepTarget: number | null;
  /** The number of active minutes of the week. */
  activeMinutes: number | null;
  /** The number of active calories of the week. */
  activeCalories: number | null;
};

/** The recovery of the week. */
export type WeeklyRecoverySummary = {
  /** The state of the recovery at the end of the week. */
  state: "ready" | "mostly_ready" | "moderate_recovery_needed" | "recovery_recommended" | "insufficient_data";
  /** The average sleep of the week, in minutes. */
  averageSleepMinutes: number | null;
  /** The daily sleep target, in minutes. */
  sleepTargetMinutes: number | null;
  /** The number of rest days of the week. */
  restDays: number;
  /** The inputs the estimate could not use. */
  missingInputs: string[];
};

/** The goal of the user, seen through the week. */
export type WeeklyGoalSummary = {
  /** The kind of the goal. */
  type: "weight_loss" | "weight_gain" | "maintain" | "unknown";
  /** The weight the goal started from, in kilograms. */
  startWeightKg: number | null;
  /** The last known weight, in kilograms. */
  currentWeightKg: number | null;
  /** The weight the goal aims for, in kilograms. */
  targetWeightKg: number | null;
  /** The progress towards the goal, from 0 to 1. */
  progressPercent: number | null;
  /** The weight the week started at, in kilograms. */
  weekStartWeightKg: number | null;
  /** The average weight of the week, in kilograms. */
  weekAverageWeightKg: number | null;
  /** The average weight of the week before, in kilograms. */
  previousWeekAverageWeightKg: number | null;
};

/** The body metrics of the week. */
export type WeeklyBodySummary = {
  /** The number of measurements the week carries. */
  sampleCount: number;
  /** The share of the days of the week that carry a measurement. */
  dataCompleteness: number;
  /** The average body fat of the week, in percent. */
  averageBodyFatPercent: number | null;
  /** The average waist of the week, in centimeters. */
  averageWaistCm: number | null;
};

/** One insight of the report. */
export type WeeklyInsight = {
  /** The kind of the insight. */
  kind: WeeklyInsightKind;
  /** The priority of the insight. A lower number is more important. */
  priority: number;
  /** The title of the insight, described and not written. */
  title: CopyDescriptor;
  /** The explanation of the insight, described and not written. */
  message: CopyDescriptor;
  /** The numbers the insight is based on. */
  evidence: {
    metric: string;
    current: number | null;
    previous: number | null;
    target: number | null;
    unit: string | null;
  }[];
};

/** The achievement of the week. */
export type WeeklyHighlight = {
  /** The kind of the achievement. */
  kind: WeeklyHighlightKind;
  /** The explanation of the achievement, described and not written. */
  message: CopyDescriptor;
};

/** The one improvement area of the week. */
export type WeeklyImprovementArea = {
  /** The kind of the improvement. */
  kind: WeeklyImprovementKind;
  /** The title of the improvement, described and not written. */
  title: CopyDescriptor;
  /** The explanation of the improvement, described and not written. */
  message: CopyDescriptor;
  /** The suggested action, described and not written. */
  suggestion: CopyDescriptor;
  /** The gap between the week and the target. */
  gap: number | null;
  /** The unit of the gap. */
  unit: string | null;
};

/** One target of the next week. */
export type WeeklyFocusTarget = {
  /** The kind of the target. */
  kind: WeeklyFocusKind;
  /** The value the target aims for. */
  target: number;
  /** The unit of the target. */
  unit: string;
  /** The number of days the target applies to. */
  days: number | null;
};

/**
 * The consistency score of the week.
 *
 * The score is a coaching score against the goals of the user. It is never a
 * medical score and it is never compared with another user.
 */
export type WeeklyScore = {
  /** The score, from 0 to 100. */
  score: number | null;
  /** The components the score is made of. */
  components: {
    id: "workout" | "nutrition" | "missions" | "recovery" | "activity";
    /** The share of the component that was reached, from 0 to 1. */
    value: number | null;
    /** The weight of the component in the score. */
    weight: number;
  }[];
};

/**
 * The content of a weekly report.
 *
 * The content is the part of the report that reads as prose. Every sentence
 * of it is a copy descriptor, so the client renders it in the language of the
 * reader. Every number of it comes from the deterministic engine.
 */
export type WeeklyReportContent = {
  /** The headline of the report, described and not written. */
  headline: CopyDescriptor;
  /**
   * The summary of the week.
   *
   * A summary is made of one sentence per part of the week that carried
   * data, so it is a list and not a single string.
   */
  summary: CopyDescriptor[];
  /** The insights of the week, the most important first. */
  insights: WeeklyInsight[];
  /** The achievement of the week, when there is one. */
  highlight: WeeklyHighlight | null;
  /** The one improvement area of the week. */
  improvementArea: WeeklyImprovementArea | null;
  /** The targets of the next week. */
  nextWeekFocus: WeeklyFocusTarget[];
};

/** A weekly report of a user. */
export type WeeklyReport = {
  id: string;
  userId: string;
  /** The first day of the week, as `YYYY-MM-DD`. */
  periodStart: string;
  /** The last day of the week, as `YYYY-MM-DD`. */
  periodEnd: string;
  /** The timezone the week was calculated in. */
  timezone: string;
  /**
   * How deep the report is.
   *
   * The Free plan reads a `BASIC` report and the paid plans read a `FULL`
   * one. The depth is resolved from the entitlements of the user, so the
   * server decides it and the client only renders it.
   */
  depth: WeeklyReportDepth;
  status: WeeklyReportStatus;
  emailStatus: WeeklyReportEmailStatus;
  /** The metrics of the week at a glance. */
  overview: WeeklyMetric[];
  goal: WeeklyGoalSummary;
  workout: WeeklyWorkoutSummary;
  nutrition: WeeklyNutritionSummary;
  activity: WeeklyActivitySummary;
  recovery: WeeklyRecoverySummary;
  missions: WeeklyMissionSummary;
  body: WeeklyBodySummary;
  /** The comparisons with the week before. */
  trends: WeeklyMetric[];
  /** The content of the report. */
  content: WeeklyReportContent;
  /** The consistency score of the week. */
  score: WeeklyScore;
  /** True when the week before has no report to compare with. */
  isFirstReport: boolean;
  generatedAt: string | null;
  aiGeneratedAt: string | null;
  emailedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** One entry of the history of the reports. */
export type WeeklyReportListItem = {
  id: string;
  periodStart: string;
  periodEnd: string;
  /** The headline of the report, described and not written. */
  headline: CopyDescriptor;
  /** The share of the missions that were completed, from 0 to 1. */
  completionRate: number | null;
  /** The score of the week, from 0 to 100. */
  score: number | null;
  generatedAt: string | null;
};

/** The response of `GET /reports`. */
export type WeeklyReportListResponse = {
  reports: WeeklyReportListItem[];
};

/** The response of `GET /reports/latest`. */
export type WeeklyReportLatestResponse = {
  report: WeeklyReport | null;
};

/** The response of `GET /reports/:id`. */
export type WeeklyReportDetailResponse = {
  report: WeeklyReport;
};

/** The preferences of the weekly report of a user. */
export type WeeklyReportPreferences = {
  /** True when the user wants the weekly report. */
  enabled: boolean;
  /** The day of the week the report is delivered on, from 0 to 6. */
  deliveryDay: number;
  /** The hour of the day the report is delivered at, from 0 to 23. */
  deliveryHour: number;
  /** The timezone the delivery happens in. */
  timezone: string;
  /** How much of the report the email carries. */
  detailLevel: WeeklyReportDetailLevel;
  /** True when the user wants the email. */
  emailEnabled: boolean;
};

/** The request body of `PUT /reports/preferences`. */
export type WeeklyReportPreferencesRequest = WeeklyReportPreferences;

/**
 * Stable, public weekly report error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `REPORT_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type WeeklyReportErrorCode =
  | "INVALID_REQUEST"
  | "REPORT_NOT_FOUND"
  | "REPORT_INTERNAL_ERROR";
