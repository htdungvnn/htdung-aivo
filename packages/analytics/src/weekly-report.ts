/**
 * The weekly report engine.
 *
 * The engine turns the data of a week into the report of that week. It is
 * pure: it takes the data of the week and the data of the week before, and
 * it returns the report. It never reads a clock, never reads a database and
 * never asks a model for a number.
 *
 * The rules that shape the whole engine:
 *
 * 1. A missing value stays missing. A metric that was never recorded carries
 *    the state `NO_DATA` and never becomes a zero.
 * 2. The comparison is against the equivalent week before it. The first
 *    report of a user has no baseline at all and shows no comparison.
 * 3. A rise is not a win. The direction of a change is reported as it is;
 *    whether it is good is the job of the goal of the user, and the engine
 *    never ranks two users against each other.
 * 4. The engine never writes a sentence. Every sentence of the report is a
 *    copy descriptor: the engine decides which sentence applies and which
 *    numbers it is based on, and the client writes the words in the language
 *    of the reader.
 */

import type {
  AnalysisMealPhoto,
  CopyDescriptor,
  ProgramSlot,
  WeeklyActivitySummary,
  WeeklyBodySummary,
  WeeklyComparison,
  WeeklyFocusTarget,
  WeeklyGoalSummary,
  WeeklyHighlight,
  WeeklyHighlightKind,
  WeeklyImprovementArea,
  WeeklyImprovementKind,
  WeeklyInsight,
  WeeklyInsightKind,
  WeeklyMetric,
  WeeklyMetricState,
  WeeklyMissionSummary,
  WeeklyNutritionSummary,
  WeeklyRecoverySummary,
  WeeklyReportContent,
  WeeklyReportDepth,
  WeeklyScore,
  WeeklyTrendState,
  WeeklyWorkoutSummary,
  WeeklyLoadSummary,
  WeeklyProgression,
} from "@aivo/types";

import { addDays, startOfWeek } from "./period";
import { calculateLoadAnalytics, acwrState, type LoadDayInput } from "./load-analytics";
import {
  nextWeekPrescription,
  type SlotOutcome,
} from "./strength";

/**
 * The outcome of a slot of the program of the week.
 *
 * The outcome is what the user actually did. It is the input of the
 * progression of the next week.
 */
export type WeeklySlotOutcome = SlotOutcome;

/**
 * The inputs of the weekly report engine.
 *
 * Every input is the data of the week or of the week before it, already
 * aggregated by the caller. The engine never reads a repository.
 */
export type WeeklyReportEngineInput = {
  /** The first day of the week, as `YYYY-MM-DD`. */
  periodStart: string;
  /** The last day of the week, as `YYYY-MM-DD`. */
  periodEnd: string;
  /** True when the week before has a report to compare with. */
  hasBaseline: boolean;

  /** The sessions of the week. */
  sessions: WeeklySessionInput[];
  /** The sessions of the week before. */
  previousSessions: WeeklySessionInput[];
  /** The number of sessions that were planned for the week. */
  plannedSessions: number | null;
  /**
   * The outcomes of the slots of the program of the week.
   *
   * The list is empty when the product does not know the program of the
   * user, and the progression is then empty too.
   */
  slotOutcomes?: WeeklySlotOutcome[];
  /**
   * The slots of the program of the user.
   *
   * The slots are the baseline the progression moves. Without them the
   * progression is empty.
   */
  programSlots?: ProgramSlot[];
  /**
   * The index of the week of the program.
   *
   * The index is zero for the first week of the program, and it decides the
   * deload weeks.
   */
  programWeekIndex?: number;
  /**
   * The load of every day of the training, most recent last.
   *
   * The list carries the 28 days the workload ratio needs. It is empty for a
   * user who never trained.
   */
  loadDays?: LoadDayInput[];

  /** The nutrition of every day that carries data, for the week and the week before. */
  nutritionDays: WeeklyNutritionDay[];
  /** The nutrition of the week before. */
  previousNutritionDays: WeeklyNutritionDay[];
  /**
   * The meals of the week that have a photo.
   *
   * The photos are the input of the nutrition of the report, so they are
   * shown next to the numbers. The list is empty for a plan that does not
   * carry the feature, and for a week whose photos were already deleted.
   */
  mealPhotos: AnalysisMealPhoto[];
  /** The daily calorie target. */
  targetCalories: number | null;
  /** The daily protein target, in grams. */
  targetProteinGrams: number | null;

  /** The progress of every day of the week. */
  missionDays: WeeklyMissionDay[];
  /** The progress of every day of the week before. */
  previousMissionDays: WeeklyMissionDay[];
  /** The current streak, in days. */
  currentStreak: number;
  /** The longest streak of the user, in days. */
  longestStreak: number;

  /** The kind of the goal. */
  goalType: WeeklyGoalSummary["type"];
  /** The weight the goal started from, in kilograms. */
  goalStartWeightKg: number | null;
  /** The weight the goal aims for, in kilograms. */
  goalTargetWeightKg: number | null;
  /** The last known weight, in kilograms. */
  currentWeightKg: number | null;
  /** The average weight of the week, in kilograms. */
  weekAverageWeightKg: number | null;
  /** The average weight of the week before, in kilograms. */
  previousWeekAverageWeightKg: number | null;
  /** The weight the week started at, in kilograms. */
  weekStartWeightKg: number | null;

  /** The measurements of the week. */
  bodyMeasurements: WeeklyBodyMeasurement[];

  /** True when a source of activity is connected. */
  activityTracked: boolean;
  /** The number of steps of the week. */
  steps: number | null;
  /** The daily step target. */
  dailyStepTarget: number | null;
  /** The number of active minutes of the week. */
  activeMinutes: number | null;
  /** The number of active calories of the week. */
  activeCalories: number | null;

  /** The state of the recovery at the end of the week. */
  recoveryState: WeeklyRecoverySummary["state"];
  /** The average sleep of the week, in minutes. */
  averageSleepMinutes: number | null;
  /** The daily sleep target, in minutes. */
  sleepTargetMinutes: number | null;
  /** The inputs the recovery estimate could not use. */
  recoveryMissingInputs: string[];

  /**
   * How deep the report is.
   *
   * The depth is resolved from the entitlements of the user, never by the
   * client. The `BASIC` report holds the summary of the week: the sessions,
   * the calories, the streak and the score. The `FULL` report adds the
   * numbers that only a paid plan carries.
   *
   * The default is `FULL`, so an engine that is called without a depth keeps
   * the whole report.
   */
  depth?: WeeklyReportDepth;
};

/** One session of the week, as the engine reads it. */
export type WeeklySessionInput = {
  /** The local day of the session, as `YYYY-MM-DD`. */
  date: string;
  /** The duration of the session, in seconds. */
  durationSeconds: number;
  /** The load of the session, in arbitrary units. */
  load: number;
  /** The load of every muscle group of the session. */
  muscleLoad: { muscleGroup: string; load: number }[];
};

/** The nutrition of one day, as the engine reads it. */
export type WeeklyNutritionDay = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  calories: number;
  proteinGrams: number;
};

/** The progress of one day, as the engine reads it. */
export type WeeklyMissionDay = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  /** The number of missions that were completed. */
  completedMissions: number;
  /** The number of missions the day offered. */
  totalMissions: number;
  /** True when the day was a perfect day. */
  perfectDay: boolean;
  /** The XP the day earned. */
  earnedXp: number;
};

/** One measurement of the body, as the engine reads it. */
export type WeeklyBodyMeasurement = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  weightKg: number;
  bodyFatPercent: number | null;
  waistCm: number | null;
};

/**
 * The priorities of the insights.
 *
 * The order is the order of the specification: a recovery issue comes first,
 * the goal comes second, and the habits come last.
 */
export const WEEKLY_INSIGHT_PRIORITIES: Record<WeeklyInsightKind, number> = {
  RECOVERY: 0,
  GOAL: 1,
  NUTRITION: 2,
  TRAINING: 3,
  MISSIONS: 4,
  ACTIVITY: 5,
  BODY: 6,
};

/**
 * The weights of the consistency score.
 *
 * The score is a coaching score against the goals of the user. It is never a
 * medical score and it is never compared with another user.
 */
export const WEEKLY_SCORE_WEIGHTS = {
  workout: 0.3,
  nutrition: 0.25,
  missions: 0.2,
  recovery: 0.15,
  activity: 0.1,
} as const;

/** The number of days of a week. */
export const WEEK_DAYS = 7;

/**
 * The range of the week a day belongs to.
 *
 * The week starts on a Monday and ends on a Sunday, so the days of the week
 * are the same seven days for every user, whatever their timezone.
 */
export function resolveWeekRange(dateKey: string): {
  from: string;
  to: string;
} {
  const from = startOfWeek(dateKey);

  return { from, to: addDays(from, WEEK_DAYS - 1) };
}

/**
 * The range of the week before a week.
 *
 * The two ranges always cover the same number of days, so the two weeks are
 * always equivalent.
 */
export function previousWeekRange(range: {
  from: string;
  to: string;
}): { from: string; to: string } {
  return {
    from: addDays(range.from, -WEEK_DAYS),
    to: addDays(range.from, -1),
  };
}

/**
 * The seven days of a week.
 */
export function weeklyReportWeekdays(range: {
  from: string;
  to: string;
}): string[] {
  const days: string[] = [];

  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    days.push(day);
  }

  return days;
}

/**
 * The average of a list of values.
 *
 * @returns `null` for an empty list, so that an empty week never becomes a
 * zero.
 */
function mean(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * The share of the tracked days that stayed inside the calorie band.
 *
 * A day does not have to hit the target exactly: a five percent band
 * forgives the rounding of the data.
 */
export function countDaysWithinCalorieTarget(
  days: WeeklyNutritionDay[],
  target: number | null,
): number | null {
  if (target === null || target <= 0 || days.length === 0) {
    return null;
  }

  const minimum = target * 0.95;
  const maximum = target * 1.05;

  return days.filter(
    (day) => day.calories >= minimum && day.calories <= maximum,
  ).length;
}

/**
 * The number of days that reached the protein target.
 */
export function countDaysReachingProteinTarget(
  days: WeeklyNutritionDay[],
  target: number | null,
): number | null {
  if (target === null || target <= 0 || days.length === 0) {
    return null;
  }

  return days.filter((day) => day.proteinGrams >= target).length;
}

/**
 * The training of the week.
 */
export function buildWeeklyWorkout(
  input: WeeklyReportEngineInput,
): WeeklyWorkoutSummary {
  const durationSeconds = input.sessions.reduce(
    (total, session) => total + session.durationSeconds,
    0,
  );

  const muscleLoad = new Map<string, number>();

  for (const session of input.sessions) {
    for (const muscle of session.muscleLoad) {
      muscleLoad.set(
        muscle.muscleGroup,
        (muscleLoad.get(muscle.muscleGroup) ?? 0) + muscle.load,
      );
    }
  }

  const completed = input.sessions.length;

  return {
    completedSessions: completed,
    plannedSessions: input.plannedSessions,
    completionRate:
      input.plannedSessions !== null && input.plannedSessions > 0
        ? Math.min(1, completed / input.plannedSessions)
        : null,
    durationMinutes: Math.round(durationSeconds / 60),
    averageDurationMinutes:
      completed === 0 ? null : Math.round(durationSeconds / 60 / completed),
    trainingLoad: Math.round(
      input.sessions.reduce((total, session) => total + session.load, 0),
    ),
    topMuscleGroups: [...muscleLoad.entries()]
      .map(([muscleGroup, load]) => ({ muscleGroup, load: Math.round(load) }))
      .sort((left, right) => right.load - left.load)
      .slice(0, 3),
    missedSessions:
      input.plannedSessions === null
        ? null
        : Math.max(0, input.plannedSessions - completed),
    progression: buildWeeklyProgression(input),
    load: buildWeeklyLoad(input),
  };
}

/**
 * The progression of the exercises of the week.
 *
 * The progression is empty for a `BASIC` report: it is one of the numbers a
 * paid plan adds, and a formula the user never sees cannot be sold.
 */
export function buildWeeklyProgression(
  input: WeeklyReportEngineInput,
): WeeklyProgression[] {
  if (input.depth === "BASIC") {
    return [];
  }

  const slots = input.programSlots ?? [];
  const outcomes = input.slotOutcomes ?? [];

  if (slots.length === 0 || outcomes.length === 0) {
    return [];
  }

  return nextWeekPrescription({
    slots,
    lastWeek: outcomes,
    weekIndex: input.programWeekIndex ?? 0,
  }).map((progression) => ({
    exerciseId: progression.exerciseId,
    sets: progression.sets,
    reps: progression.reps,
    holdSeconds: progression.holdSeconds,
    decision: progression.decision,
    achievedDifficulty: progression.achievedDifficulty,
  }));
}

/**
 * The load of the week, seen through the workload ratio.
 *
 * The summary is `null` for a `BASIC` report and for a user without 28 days
 * of history: the ratio built on a week is a guess.
 */
export function buildWeeklyLoad(
  input: WeeklyReportEngineInput,
): WeeklyLoadSummary | null {
  if (input.depth === "BASIC") {
    return null;
  }

  const days = input.loadDays ?? [];

  if (days.length === 0) {
    return null;
  }

  const load = calculateLoadAnalytics(days, input.periodEnd);

  if (!load) {
    return null;
  }

  return {
    acuteLoad: load.acuteLoad,
    chronicLoad: load.chronicLoad,
    acwr: load.acwr,
    acwrState: load.acwr === null ? "SWEET_SPOT" : acwrState(load.acwr),
    monotony: load.monotony,
    strain: load.strain,
  };
}

/**
 * The nutrition of the week.
 */
export function buildWeeklyNutrition(
  input: WeeklyReportEngineInput,
): WeeklyNutritionSummary {
  const calories = input.nutritionDays.map((day) => day.calories);
  const proteins = input.nutritionDays.map((day) => day.proteinGrams);

  return {
    averageCalories: mean(calories),
    targetCalories: input.targetCalories,
    averageProteinGrams: mean(proteins),
    targetProteinGrams: input.targetProteinGrams,
    loggedDays: input.nutritionDays.length,
    expectedDays: WEEK_DAYS,
    mealPhotos: input.mealPhotos,
    daysWithinCalorieTarget: countDaysWithinCalorieTarget(
      input.nutritionDays,
      input.targetCalories,
    ),
    daysReachingProteinTarget: countDaysReachingProteinTarget(
      input.nutritionDays,
      input.targetProteinGrams,
    ),
    calorieAdherence:
      input.targetCalories !== null &&
      input.targetCalories > 0 &&
      input.nutritionDays.length > 0
        ? (countDaysWithinCalorieTarget(
            input.nutritionDays,
            input.targetCalories,
          ) ?? 0) / input.nutritionDays.length
        : null,
    proteinAdherence:
      input.targetProteinGrams !== null &&
      input.targetProteinGrams > 0 &&
      input.nutritionDays.length > 0
        ? (countDaysReachingProteinTarget(
            input.nutritionDays,
            input.targetProteinGrams,
          ) ?? 0) / input.nutritionDays.length
        : null,
  };
}

/**
 * The missions and the streak of the week.
 */
export function buildWeeklyMissions(
  input: WeeklyReportEngineInput,
): WeeklyMissionSummary {
  const completedMissions = input.missionDays.reduce(
    (total, day) => total + day.completedMissions,
    0,
  );

  const totalMissions = input.missionDays.reduce(
    (total, day) => total + day.totalMissions,
    0,
  );

  const earnedXp = input.missionDays.reduce(
    (total, day) => total + day.earnedXp,
    0,
  );

  const previousEarnedXp = input.previousMissionDays.reduce(
    (total, day) => total + day.earnedXp,
    0,
  );

  return {
    completedMissions,
    totalMissions,
    completionRate:
      totalMissions > 0 ? completedMissions / totalMissions : null,
    perfectDays: input.missionDays.filter((day) => day.perfectDay).length,
    earnedXp,
    previousEarnedXp: input.hasBaseline ? previousEarnedXp : null,
    currentStreak: input.currentStreak,
    longestStreak: input.longestStreak,
  };
}

/**
 * The activity of the week.
 *
 * The steps only exist when a source of activity is connected. Without one,
 * the activity says so instead of showing a zero.
 */
export function buildWeeklyActivity(
  input: WeeklyReportEngineInput,
): WeeklyActivitySummary {
  return {
    tracked: input.activityTracked,
    steps: input.activityTracked ? input.steps : null,
    averageDailySteps:
      input.activityTracked && input.steps !== null
        ? Math.round(input.steps / WEEK_DAYS)
        : null,
    dailyStepTarget: input.dailyStepTarget,
    activeMinutes: input.activityTracked ? input.activeMinutes : null,
    activeCalories: input.activityTracked ? input.activeCalories : null,
  };
}

/**
 * The recovery of the week.
 */
export function buildWeeklyRecovery(
  input: WeeklyReportEngineInput,
): WeeklyRecoverySummary {
  return {
    state: input.recoveryState,
    averageSleepMinutes: input.averageSleepMinutes,
    sleepTargetMinutes: input.sleepTargetMinutes,
    restDays: input.missionDays.filter((day) => day.totalMissions === 0).length,
    missingInputs: input.recoveryMissingInputs,
  };
}

/**
 * The goal of the user, seen through the week.
 */
export function buildWeeklyGoal(
  input: WeeklyReportEngineInput,
): WeeklyGoalSummary {
  const span =
    input.goalStartWeightKg !== null && input.goalTargetWeightKg !== null
      ? input.goalStartWeightKg - input.goalTargetWeightKg
      : null;

  const progressPercent =
    span !== null &&
    span !== 0 &&
    input.goalStartWeightKg !== null &&
    input.currentWeightKg !== null
      ? Math.max(
          0,
          Math.min(
            1,
            (input.goalStartWeightKg - input.currentWeightKg) / span,
          ),
        )
      : null;

  return {
    type: input.goalType,
    startWeightKg: input.goalStartWeightKg,
    currentWeightKg: input.currentWeightKg,
    targetWeightKg: input.goalTargetWeightKg,
    progressPercent,
    weekStartWeightKg: input.weekStartWeightKg,
    weekAverageWeightKg: input.weekAverageWeightKg,
    previousWeekAverageWeightKg: input.hasBaseline
      ? input.previousWeekAverageWeightKg
      : null,
  };
}

/**
 * The body metrics of the week.
 */
export function buildWeeklyBody(
  input: WeeklyReportEngineInput,
): WeeklyBodySummary {
  const days = new Set(input.bodyMeasurements.map((measurement) => measurement.date));

  const bodyFat = input.bodyMeasurements
    .map((measurement) => measurement.bodyFatPercent)
    .filter((value): value is number => value !== null);

  const waist = input.bodyMeasurements
    .map((measurement) => measurement.waistCm)
    .filter((value): value is number => value !== null);

  return {
    sampleCount: input.bodyMeasurements.length,
    dataCompleteness: Math.min(1, days.size / WEEK_DAYS),
    averageBodyFatPercent: mean(bodyFat),
    averageWaistCm: mean(waist),
  };
}

/**
 * Build a comparison between two values.
 *
 * @returns `null` when there is no baseline: the first report of a user has
 * nothing to compare with.
 */
export function buildWeeklyComparison(
  current: number | null,
  previous: number | null,
  hasBaseline: boolean,
): WeeklyComparison | null {
  if (!hasBaseline || current === null || previous === null) {
    return null;
  }

  const absoluteChange = current - previous;

  return {
    previous,
    absoluteChange,
    percentageChange:
      previous === 0 ? null : (absoluteChange / Math.abs(previous)) * 100,
    direction:
      absoluteChange > 0 ? "up" : absoluteChange < 0 ? "down" : "stable",
  };
}

/**
 * Build a metric of the report.
 */
function buildMetric(
  id: string,
  unit: string,
  value: number | null,
  target: number | null = null,
  comparison: WeeklyComparison | null = null,
): WeeklyMetric {
  const state: WeeklyMetricState =
    value === null ? "NO_DATA" : target !== null && target <= 0 ? "NOT_APPLICABLE" : "VALUE";

  return { id, value, unit, state, target, comparison };
}

/**
 * The metrics of the week at a glance.
 *
 * The overview carries five to seven metrics at most: a report that shows
 * everything shows nothing.
 */
export function buildWeeklyOverview(
  input: WeeklyReportEngineInput,
  workout: WeeklyWorkoutSummary,
  nutrition: WeeklyNutritionSummary,
  missions: WeeklyMissionSummary,
  activity: WeeklyActivitySummary,
  goal: WeeklyGoalSummary,
): WeeklyMetric[] {
  const previousSessions = input.previousSessions.length;

  return [
    buildMetric(
      "workout.sessions",
      "sessions",
      workout.completedSessions,
      workout.plannedSessions,
      buildWeeklyComparison(
        workout.completedSessions,
        input.hasBaseline ? previousSessions : null,
        input.hasBaseline,
      ),
    ),
    buildMetric(
      "workout.minutes",
      "min",
      workout.durationMinutes,
      null,
      buildWeeklyComparison(
        workout.durationMinutes,
        input.hasBaseline
          ? Math.round(
              input.previousSessions.reduce(
                (total, session) => total + session.durationSeconds,
                0,
              ) / 60,
            )
          : null,
        input.hasBaseline,
      ),
    ),
    buildMetric(
      "nutrition.calories",
      "kcal",
      nutrition.averageCalories === null
        ? null
        : Math.round(nutrition.averageCalories),
      nutrition.targetCalories,
      buildWeeklyComparison(
        nutrition.averageCalories === null
          ? null
          : Math.round(nutrition.averageCalories),
        input.hasBaseline
          ? (mean(
              input.previousNutritionDays.map((day) => day.calories),
            ) ?? null)
          : null,
        input.hasBaseline,
      ),
    ),
    buildMetric(
      "nutrition.protein",
      "g",
      nutrition.averageProteinGrams === null
        ? null
        : Math.round(nutrition.averageProteinGrams),
      nutrition.targetProteinGrams,
      buildWeeklyComparison(
        nutrition.averageProteinGrams === null
          ? null
          : Math.round(nutrition.averageProteinGrams),
        input.hasBaseline
          ? (mean(
              input.previousNutritionDays.map((day) => day.proteinGrams),
            ) ?? null)
          : null,
        input.hasBaseline,
      ),
    ),
    buildMetric(
      "missions.completion",
      "percent",
      missions.completionRate === null
        ? null
        : Math.round(missions.completionRate * 100),
      null,
      buildWeeklyComparison(
        missions.completionRate === null
          ? null
          : Math.round(missions.completionRate * 100),
        input.hasBaseline ? previousMissionCompletion(input) : null,
        input.hasBaseline,
      ),
    ),
    buildMetric(
      "streak.days",
      "days",
      missions.currentStreak,
      null,
      null,
    ),
    buildMetric(
      "goal.progress",
      "percent",
      goal.progressPercent === null
        ? null
        : Math.round(goal.progressPercent * 100),
      null,
      null,
    ),
    buildMetric(
      "activity.steps",
      "steps",
      activity.steps,
      activity.dailyStepTarget === null
        ? null
        : activity.dailyStepTarget * WEEK_DAYS,
      null,
    ),
  ];
}

/**
 * The completion of the missions of the week before, in percent.
 */
function previousMissionCompletion(input: WeeklyReportEngineInput): number | null {
  const completed = input.previousMissionDays.reduce(
    (total, day) => total + day.completedMissions,
    0,
  );

  const total = input.previousMissionDays.reduce(
    (sum, day) => sum + day.totalMissions,
    0,
  );

  return total > 0 ? Math.round((completed / total) * 100) : null;
}

/**
 * The comparisons of the week.
 *
 * The trends are the metrics of the overview that carry a comparison, so a
 * client never has to look for them.
 */
export function buildWeeklyTrends(overview: WeeklyMetric[]): WeeklyMetric[] {
  return overview
    .filter((metric) => metric.comparison !== null)
    .map((metric) => ({
      ...metric,
      comparison: metric.comparison,
    }));
}

/**
 * The state of the comparison of a metric, as a client reads it.
 */
export function weeklyTrendState(
  metric: WeeklyMetric,
  hasBaseline: boolean,
): WeeklyTrendState {
  if (!hasBaseline) {
    return "no_baseline";
  }

  if (metric.comparison === null) {
    return "insufficient_data";
  }

  return metric.comparison.direction;
}

/**
 * The insights of the week.
 *
 * Every insight is built from a metric the engine already calculated, and
 * every insight carries its evidence. The model may rewrite the wording, but
 * it never adds an insight and never removes one.
 */
export function buildWeeklyInsights(
  input: WeeklyReportEngineInput,
  workout: WeeklyWorkoutSummary,
  nutrition: WeeklyNutritionSummary,
  missions: WeeklyMissionSummary,
  goal: WeeklyGoalSummary,
): WeeklyInsight[] {
  const insights: WeeklyInsight[] = [];

  if (input.recoveryState === "recovery_recommended") {
    insights.push({
      kind: "RECOVERY",
      priority: WEEKLY_INSIGHT_PRIORITIES.RECOVERY,
      title: { key: "engineCopy.insight.recovery.title" },
      message: { key: "engineCopy.insight.recovery.message" },
      evidence: [
        { metric: "recovery.state", current: 1, previous: null, target: null, unit: "state" },
      ],
    });
  }

  if (goal.progressPercent !== null) {
    insights.push({
      kind: "GOAL",
      priority: WEEKLY_INSIGHT_PRIORITIES.GOAL,
      title: { key: "engineCopy.insight.goal.title" },
      message: {
        key: "engineCopy.insight.goal.message",
        vars: { percent: Math.round(goal.progressPercent * 100) },
      },
      evidence: [
        {
          metric: "goal.progress",
          current: Math.round(goal.progressPercent * 100),
          previous: null,
          target: 100,
          unit: "percent",
        },
      ],
    });
  }

  if (nutrition.proteinAdherence !== null) {
    insights.push({
      kind: "NUTRITION",
      priority: WEEKLY_INSIGHT_PRIORITIES.NUTRITION,
      title: { key: "engineCopy.insight.protein.title" },
      message: {
        key: "engineCopy.insight.protein.message",
        vars: {
          days: nutrition.daysReachingProteinTarget ?? 0,
          logged: nutrition.loggedDays,
        },
      },
      evidence: [
        {
          metric: "nutrition.protein_adherence",
          current: Math.round(nutrition.proteinAdherence * 100),
          previous: null,
          target: 100,
          unit: "percent",
        },
      ],
    });
  }

  if (input.hasBaseline) {
    const previousSessions = input.previousSessions.length;

    if (workout.completedSessions !== previousSessions) {
      const improved = workout.completedSessions > previousSessions;

      insights.push({
        kind: "TRAINING",
        priority: WEEKLY_INSIGHT_PRIORITIES.TRAINING,
        title: {
          key: improved
            ? "engineCopy.insight.trainingImproved.title"
            : "engineCopy.insight.trainingDropped.title",
        },
        message: {
          key: improved
            ? "engineCopy.insight.trainingImproved.message"
            : "engineCopy.insight.trainingDropped.message",
          vars: {
            count: workout.completedSessions,
            diff: Math.abs(workout.completedSessions - previousSessions),
          },
        },
        evidence: [
          {
            metric: "workout.sessions",
            current: workout.completedSessions,
            previous: previousSessions,
            target: workout.plannedSessions,
            unit: "sessions",
          },
        ],
      });
    }
  }

  if (missions.completionRate !== null) {
    insights.push({
      kind: "MISSIONS",
      priority: WEEKLY_INSIGHT_PRIORITIES.MISSIONS,
      title: { key: "engineCopy.insight.missions.title" },
      message: {
        key: "engineCopy.insight.missions.message",
        vars: {
          completed: missions.completedMissions,
          total: missions.totalMissions,
        },
      },
      evidence: [
        {
          metric: "missions.completion",
          current: Math.round(missions.completionRate * 100),
          previous: null,
          target: 100,
          unit: "percent",
        },
      ],
    });
  }

  if (input.activityTracked && input.steps !== null) {
    insights.push({
      kind: "ACTIVITY",
      priority: WEEKLY_INSIGHT_PRIORITIES.ACTIVITY,
      title: { key: "engineCopy.insight.activity.title" },
      message: {
        key: "engineCopy.insight.activity.message",
        vars: {
          steps: input.steps,
          perDay: Math.round(input.steps / WEEK_DAYS),
        },
      },
      evidence: [
        {
          metric: "activity.steps",
          current: input.steps,
          previous: null,
          target: input.dailyStepTarget === null ? null : input.dailyStepTarget * WEEK_DAYS,
          unit: "steps",
        },
      ],
    });
  }

  if (goal.weekAverageWeightKg !== null && input.hasBaseline) {
    const change = goal.weekAverageWeightKg - (goal.previousWeekAverageWeightKg ?? goal.weekAverageWeightKg);

    insights.push({
      kind: "BODY",
      priority: WEEKLY_INSIGHT_PRIORITIES.BODY,
      title: { key: "engineCopy.insight.body.title" },
      message: {
        key: "engineCopy.insight.body.message",
        vars: { change: `${change > 0 ? "+" : ""}${change.toFixed(1)}` },
      },
      evidence: [
        {
          metric: "body.weight_average",
          current: Number(goal.weekAverageWeightKg.toFixed(2)),
          previous:
            goal.previousWeekAverageWeightKg === null
              ? null
              : Number(goal.previousWeekAverageWeightKg.toFixed(2)),
          target: goal.targetWeightKg,
          unit: "kg",
        },
      ],
    });
  }

  return insights.sort(
    (left, right) =>
      left.priority - right.priority ||
      left.kind.localeCompare(right.kind),
  );
}

/**
 * The achievement of the week.
 *
 * The engine never invents an achievement: when the week carries none, the
 * report says what the user did instead.
 */
export function buildWeeklyHighlight(
  input: WeeklyReportEngineInput,
  workout: WeeklyWorkoutSummary,
  missions: WeeklyMissionSummary,
): WeeklyHighlight | null {
  if (
    workout.plannedSessions !== null &&
    workout.plannedSessions > 0 &&
    workout.completedSessions >= workout.plannedSessions
  ) {
    return {
      kind: "ALL_WORKOUTS",
      message: {
        key: "engineCopy.highlight.allWorkouts",
        vars: {
          completed: workout.completedSessions,
          planned: workout.plannedSessions,
        },
      },
    };
  }

  if (missions.perfectDays > 0) {
    return {
      kind: "PERFECT_DAYS",
      message: {
        key: "engineCopy.highlight.perfectDays",
        vars: { count: missions.perfectDays },
      },
    };
  }

  if (missions.currentStreak >= missions.longestStreak && missions.currentStreak > 0) {
    return {
      kind: "STREAK",
      message: {
        key: "engineCopy.highlight.streak",
        vars: { days: missions.currentStreak },
      },
    };
  }

  if (workout.completedSessions > 0) {
    return {
      kind: "WORKOUTS",
      message: {
        key: "engineCopy.highlight.workouts",
        vars: { count: workout.completedSessions },
      },
    };
  }

  return null;
}

/**
 * The one improvement area of the week.
 *
 * The report names exactly one area: a report that lists five weaknesses
 * helps nobody.
 */
export function buildWeeklyImprovement(
  input: WeeklyReportEngineInput,
  workout: WeeklyWorkoutSummary,
  nutrition: WeeklyNutritionSummary,
  missions: WeeklyMissionSummary,
): WeeklyImprovementArea | null {
  if (
    nutrition.targetProteinGrams !== null &&
    nutrition.averageProteinGrams !== null &&
    nutrition.averageProteinGrams < nutrition.targetProteinGrams
  ) {
    const gap = Math.round(
      nutrition.targetProteinGrams - nutrition.averageProteinGrams,
    );

    return {
      kind: "NUTRITION",
      title: { key: "engineCopy.improvement.nutrition.title" },
      message: {
        key: "engineCopy.improvement.nutrition.message",
        vars: {
          average: Math.round(nutrition.averageProteinGrams),
          target: nutrition.targetProteinGrams,
        },
      },
      suggestion: { key: "engineCopy.improvement.nutrition.suggestion" },
      gap,
      unit: "g",
    };
  }

  if (
    workout.plannedSessions !== null &&
    workout.completedSessions < workout.plannedSessions
  ) {
    const gap = workout.plannedSessions - workout.completedSessions;

    return {
      kind: "TRAINING",
      title: { key: "engineCopy.improvement.training.title" },
      message: {
        key: "engineCopy.improvement.training.message",
        vars: {
          completed: workout.completedSessions,
          planned: workout.plannedSessions,
        },
      },
      suggestion: { key: "engineCopy.improvement.training.suggestion" },
      gap,
      unit: "sessions",
    };
  }

  if (
    missions.totalMissions > 0 &&
    missions.completionRate !== null &&
    missions.completionRate < 0.8
  ) {
    return {
      kind: "MISSIONS",
      title: { key: "engineCopy.improvement.missions.title" },
      message: {
        key: "engineCopy.improvement.missions.message",
        vars: { percent: Math.round(missions.completionRate * 100) },
      },
      suggestion: { key: "engineCopy.improvement.missions.suggestion" },
      gap: missions.totalMissions - missions.completedMissions,
      unit: "missions",
    };
  }

  if (input.recoveryState === "recovery_recommended") {
    return {
      kind: "RECOVERY",
      title: { key: "engineCopy.improvement.recovery.title" },
      message: { key: "engineCopy.improvement.recovery.message" },
      suggestion: { key: "engineCopy.improvement.recovery.suggestion" },
      gap: null,
      unit: null,
    };
  }

  return null;
}

/**
 * The targets of the next week.
 *
 * The targets come from the goal and from the plan of the user, and they are
 * the input of the daily missions of the next week.
 */
export function buildWeeklyFocus(
  input: WeeklyReportEngineInput,
  workout: WeeklyWorkoutSummary,
  nutrition: WeeklyNutritionSummary,
): WeeklyFocusTarget[] {
  const focus: WeeklyFocusTarget[] = [];

  if (workout.plannedSessions !== null && workout.plannedSessions > 0) {
    focus.push({
      kind: "WORKOUT",
      target: workout.plannedSessions,
      unit: "sessions",
      days: null,
    });
  }

  if (nutrition.targetProteinGrams !== null) {
    focus.push({
      kind: "PROTEIN",
      target: nutrition.targetProteinGrams,
      unit: "g",
      days: 5,
    });
  }

  if (input.sleepTargetMinutes !== null) {
    focus.push({
      kind: "SLEEP",
      target: input.sleepTargetMinutes,
      unit: "min",
      days: 5,
    });
  }

  focus.push({
    kind: "MISSIONS",
    target: 6,
    unit: "days",
    days: 6,
  });

  return focus.slice(0, 4);
}

/**
 * The consistency score of the week.
 *
 * A component that could not be calculated is left out instead of lowering
 * the score: a user who did not log a meal is not a user who ate badly.
 */
export function buildWeeklyScore(
  workout: WeeklyWorkoutSummary,
  nutrition: WeeklyNutritionSummary,
  missions: WeeklyMissionSummary,
  activity: WeeklyActivitySummary,
  recovery: WeeklyRecoverySummary,
): WeeklyScore {
  const nutritionValue = averageAvailable([
    nutrition.calorieAdherence,
    nutrition.proteinAdherence,
  ]);

  const components: WeeklyScore["components"] = [
    {
      id: "workout",
      value: workout.completionRate,
      weight: WEEKLY_SCORE_WEIGHTS.workout,
    },
    {
      id: "nutrition",
      value: nutritionValue,
      weight: WEEKLY_SCORE_WEIGHTS.nutrition,
    },
    {
      id: "missions",
      value: missions.completionRate,
      weight: WEEKLY_SCORE_WEIGHTS.missions,
    },
    {
      id: "recovery",
      value: recoveryValue(recovery),
      weight: WEEKLY_SCORE_WEIGHTS.recovery,
    },
    {
      id: "activity",
      value:
        activity.tracked &&
        activity.dailyStepTarget !== null &&
        activity.dailyStepTarget > 0
          ? Math.min(
              1,
              (activity.steps ?? 0) / (activity.dailyStepTarget * WEEK_DAYS),
            )
          : null,
      weight: WEEKLY_SCORE_WEIGHTS.activity,
    },
  ];

  const known = components.filter(
    (component): component is WeeklyScore["components"][number] & {
      value: number;
    } => component.value !== null,
  );

  if (known.length === 0) {
    return { score: null, components };
  }

  const totalWeight = known.reduce(
    (sum, component) => sum + component.weight,
    0,
  );

  const score = known.reduce(
    (sum, component) => sum + component.value * component.weight,
    0,
  );

  return {
    score: totalWeight > 0 ? Math.round((score / totalWeight) * 100) : null,
    components,
  };
}

/**
 * The average of the values that exist.
 *
 * @returns `null` when no value exists: a component that could not be
 * calculated is left out of the score.
 */
function averageAvailable(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value !== null);

  if (known.length === 0) {
    return null;
  }

  return known.reduce((sum, value) => sum + value, 0) / known.length;
}

/**
 * The value of the recovery component of the score.
 *
 * The recovery is a coaching estimate. It only contributes to the score when
 * the user recorded enough of it: an estimate built on nothing never lowers
 * the score of a week.
 */
function recoveryValue(recovery: WeeklyRecoverySummary): number | null {
  if (recovery.averageSleepMinutes === null || recovery.sleepTargetMinutes === null) {
    return null;
  }

  return Math.min(1, recovery.averageSleepMinutes / recovery.sleepTargetMinutes);
}

/**
 * The whole content of the report.
 *
 * The headline and the summary are written by the deterministic engine, so a
 * report is complete even when the model is unavailable.
 */
export function buildWeeklyContent(
  input: WeeklyReportEngineInput,
  workout: WeeklyWorkoutSummary,
  nutrition: WeeklyNutritionSummary,
  missions: WeeklyMissionSummary,
  goal: WeeklyGoalSummary,
  insights: WeeklyInsight[],
  highlight: WeeklyHighlight | null,
  improvementArea: WeeklyImprovementArea | null,
  nextWeekFocus: WeeklyFocusTarget[],
): WeeklyReportContent {
  return {
    headline: buildHeadline(workout, missions, goal),
    summary: buildSummary(input, workout, nutrition, missions),
    insights,
    highlight,
    improvementArea,
    nextWeekFocus,
  };
}

/**
 * The headline of the report.
 *
 * The headline states the strongest fact of the week. It never overstates:
 * a week with two workouts is never a great week.
 *
 * The engine returns the descriptor of the sentence, never the sentence.
 */
export function buildHeadline(
  workout: WeeklyWorkoutSummary,
  missions: WeeklyMissionSummary,
  goal: WeeklyGoalSummary,
): CopyDescriptor {
  if (
    workout.plannedSessions !== null &&
    workout.plannedSessions > 0 &&
    workout.completedSessions >= workout.plannedSessions
  ) {
    return { key: "engineCopy.headline.completeWeek" };
  }

  if (missions.currentStreak >= 7) {
    return {
      key: "engineCopy.headline.streak",
      vars: { days: missions.currentStreak },
    };
  }

  if (goal.progressPercent !== null && goal.progressPercent >= 0.5) {
    return { key: "engineCopy.headline.halfway" };
  }

  if (workout.completedSessions > 0) {
    return {
      key: "engineCopy.headline.workouts",
      vars: { count: workout.completedSessions },
    };
  }

  return { key: "engineCopy.headline.default" };
}

/**
 * The summary of the week.
 *
 * The summary is made of one sentence per part of the week that carried
 * data, so it is a list of descriptors and not a single string.
 */
export function buildSummary(
  input: WeeklyReportEngineInput,
  workout: WeeklyWorkoutSummary,
  nutrition: WeeklyNutritionSummary,
  missions: WeeklyMissionSummary,
): CopyDescriptor[] {
  const parts: CopyDescriptor[] = [];

  if (workout.completedSessions > 0) {
    parts.push({
      key: "engineCopy.summary.workouts",
      vars: { count: workout.completedSessions },
    });
  }

  if (nutrition.loggedDays > 0) {
    parts.push({
      key: "engineCopy.summary.nutrition",
      vars: {
        logged: nutrition.loggedDays,
        expected: nutrition.expectedDays,
      },
    });
  }

  if (missions.totalMissions > 0) {
    parts.push({
      key: "engineCopy.summary.missions",
      vars: {
        completed: missions.completedMissions,
        total: missions.totalMissions,
      },
    });
  }

  if (parts.length === 0) {
    return [{ key: "engineCopy.summary.empty" }];
  }

  return parts;
}

/**
 * The whole report of a week.
 *
 * The function assembles every part of the report from the same input, so the
 * overview, the trends, the insights and the score can never disagree.
 *
 * The depth of the report decides how much the content holds. The `BASIC`
 * depth keeps the summary of the week — the headline, the summary, the
 * overview, the streak and the score — and the `FULL` depth adds the
 * insights, the achievement, the improvement area and the targets of next
 * week, which are the numbers a paid plan adds.
 */
export function buildWeeklyReport(input: WeeklyReportEngineInput): {
  overview: WeeklyMetric[];
  trends: WeeklyMetric[];
  goal: WeeklyGoalSummary;
  workout: WeeklyWorkoutSummary;
  nutrition: WeeklyNutritionSummary;
  activity: WeeklyActivitySummary;
  recovery: WeeklyRecoverySummary;
  missions: WeeklyMissionSummary;
  body: WeeklyBodySummary;
  content: WeeklyReportContent;
  score: WeeklyScore;
} {
  const workout = buildWeeklyWorkout(input);
  const nutrition = buildWeeklyNutrition(input);
  const missions = buildWeeklyMissions(input);
  const activity = buildWeeklyActivity(input);
  const recovery = buildWeeklyRecovery(input);
  const goal = buildWeeklyGoal(input);
  const body = buildWeeklyBody(input);

  const overview = buildWeeklyOverview(
    input,
    workout,
    nutrition,
    missions,
    activity,
    goal,
  );

  const trends = buildWeeklyTrends(overview);

  const full = isFullDepth(input);

  const insights = full
    ? buildWeeklyInsights(input, workout, nutrition, missions, goal)
    : [];

  const highlight = full
    ? buildWeeklyHighlight(input, workout, missions)
    : null;

  const improvementArea = full
    ? buildWeeklyImprovement(input, workout, nutrition, missions)
    : null;

  const nextWeekFocus = full
    ? buildWeeklyFocus(input, workout, nutrition)
    : [];

  const score = buildWeeklyScore(workout, nutrition, missions, activity, recovery);

  const content = buildWeeklyContent(
    input,
    workout,
    nutrition,
    missions,
    goal,
    insights,
    highlight,
    improvementArea,
    nextWeekFocus,
  );

  return {
    overview,
    trends,
    goal,
    workout,
    nutrition,
    activity,
    recovery,
    missions,
    body,
    content,
    score,
  };
}

/**
 * True when the report holds everything.
 *
 * The depth is optional, so an engine that is called without one keeps the
 * whole report. The depth of a report is never chosen by the client: the
 * server resolves it from the entitlements of the user.
 */
export function isFullDepth(input: WeeklyReportEngineInput): boolean {
  return input.depth !== "BASIC";
}
