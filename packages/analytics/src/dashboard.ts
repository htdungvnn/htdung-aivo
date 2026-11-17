/**
 * The dashboard engine.
 *
 * The dashboard is the first screen a user sees after they sign in, so it has
 * to answer four questions at once: where am I now, how am I progressing, what
 * does the data mean and what should I do next.
 *
 * Every number of the dashboard comes from this module. It is pure: it reads
 * the metrics the other engines calculated and turns them into the cards, the
 * brief, the recommendations and the score of the screen. It never reads a
 * clock, never reads a database and never asks a model for a number.
 */

import type {
  AnalysisInsight,
  ChartSeries,
  DashboardActivity,
  DashboardActivityCard,
  DashboardBody,
  DashboardBodyMetric,
  DashboardBriefItem,
  DashboardBriefKind,
  DashboardBriefValues,
  DashboardCaloriesCard,
  DashboardComparison,
  DashboardMacro,
  DashboardNutrition,
  DashboardNutritionCard,
  DashboardRecommendation,
  DashboardRecommendationKind,
  DashboardRoute,
  DashboardScore,
  DashboardScoreComponent,
  DashboardToday,
  DashboardWidgetId,
  DashboardWidgetState,
  DashboardWorkout,
  DashboardWorkoutCard,
  GoalAnalysis,
  MetricConfidence,
  RecoveryState,
  TrendDirection,
} from "@aivo/types";

import { calculatePercentageChange } from "./trends";

/** The inputs the dashboard engine reads. */
export type DashboardEngineInput = {
  /** The local date of the dashboard, as `YYYY-MM-DD`. */
  date: string;
  /** The weight of the user today, in kilograms. */
  currentWeightKg: number | null;
  /** The weight of the user yesterday, in kilograms. */
  previousWeightKg: number | null;
  /** The weight the goal aims for, in kilograms. */
  targetWeightKg: number | null;
  /** The kind of the goal. */
  goalType: GoalAnalysis["type"];
  /** The progress towards the goal, from 0 to 1. */
  goalProgressPercent: number | null;
  /** The height of the user, in centimeters. */
  heightCm: number | null;
  /** The weight of every day of the period, as a chart series. */
  weightSeries: ChartSeries;
  /** The seven day moving average of the weight, as a chart series. */
  weightMovingAverageSeries: ChartSeries;
  /** The body mass index of every measured day, as a chart series. */
  bmiSeries: ChartSeries;
  /**
   * The metric the user asked to see.
   *
   * The request is a wish, not a decision: when the data does not support
   * the metric, the engine falls back to the metric it can show.
   */
  requestedMetric?: DashboardBodyMetric;
  /** The change of the weight over the period, in kilograms. */
  weightChangeKg: number | null;
  /** The change of the weight over the period, in percent. */
  weightChangePercent: number | null;
  /** The trend of the weight. */
  weightTrend: TrendDirection;
  /** The number of measurements of the period. */
  sampleCount: number;
  /** The share of the days of the period that carry a measurement. */
  dataCompleteness: number;
  /** The confidence of the body analytics. */
  bodyConfidence: MetricConfidence;

  /** The daily step target of the plan of the user. */
  stepGoal: number | null;
  /** True when a source of steps is connected. */
  stepsTracked: boolean;
  /** The steps of today, or `null` when no source recorded any. */
  stepsToday: number | null;
  /** The steps of yesterday, or `null` when no source recorded any. */
  stepsYesterday: number | null;

  /** The calories that were consumed today. */
  consumedCaloriesToday: number | null;
  /** The calories that were consumed yesterday. */
  consumedCaloriesYesterday: number | null;
  /** The calorie target of the day. */
  calorieTarget: number | null;
  /** The protein that was consumed today, in grams. */
  proteinToday: number | null;
  /** The protein target of the day, in grams. */
  proteinTarget: number | null;
  /** The carbohydrates that were consumed today, in grams. */
  carbohydratesToday: number | null;
  /** The carbohydrate target of the day, in grams. */
  carbohydrateTarget: number | null;
  /** The fat that was consumed today, in grams. */
  fatToday: number | null;
  /** The fat target of the day, in grams. */
  fatTarget: number | null;

  /** The minutes that were trained today. */
  workoutMinutesToday: number | null;
  /** The sessions that were completed today. */
  workoutSessionsToday: number | null;
  /** The sessions that were completed during the week. */
  sessionsThisWeek: number;
  /** The minutes that were trained during the week. */
  minutesThisWeek: number;
  /** The sessions that were planned for the week. */
  plannedSessionsThisWeek: number | null;
  /** The number of sessions of the week before. */
  previousSessionsThisWeek: number | null;
  /** The number of sessions of every week of the period. */
  frequencySeries: ChartSeries;
  /** The minutes of every day of the period. */
  durationSeries: ChartSeries;
  /** The number of sessions of every day of the period. */
  dailySessionsSeries: ChartSeries;
  /** The share of the plan of the week that was completed, from 0 to 1. */
  completionRate: number | null;
  /** The trend of the number of sessions. */
  sessionsTrend: TrendDirection;
  /** The confidence of the workout analytics. */
  workoutConfidence: MetricConfidence;

  /** The calories of every day of the period. */
  caloriesSeries: ChartSeries;
  /** The protein of every day of the period. */
  proteinSeries: ChartSeries;
  /** The share of the tracked days that stayed inside the calorie band. */
  calorieAdherence: number | null;
  /** The share of the tracked days that reached the protein target. */
  proteinAdherence: number | null;
  /** The number of days with nutrition data. */
  trackedDays: number;
  /** The number of days of the period. */
  expectedDays: number;
  /** The confidence of the nutrition analytics. */
  nutritionConfidence: MetricConfidence;

  /** The state of the recovery of the user. */
  recoveryState: RecoveryState;
  /** The most important insights of the period. */
  insights: AnalysisInsight[];
  /** The moment the dashboard was calculated. */
  updatedAt: string;
};

/**
 * The thresholds of the dashboard rules.
 *
 * They live here and not inside a component, so that every rule of the screen
 * can be tuned without touching the interface.
 */
export const DASHBOARD_THRESHOLDS = {
  /** The adherence below which the calories are called out in the brief. */
  calorieAdherenceMinimum: 0.6,
  /** The adherence below which the protein is called out in the brief. */
  proteinAdherenceMinimum: 0.6,
  /** The protein that is left below which no protein action is proposed. */
  proteinRemainingMinimum: 30,
  /** The share of the macro that has to be missing before it is called out. */
  macroGapMinimum: 0.15,
  /** The number of insights the dashboard shows. */
  insightLimit: 3,
} as const;

/**
 * The share of a target that was reached.
 *
 * @returns `null` when the target is unknown or zero: a progress without a
 * target is not a number.
 */
export function calculateProgress(
  consumed: number | null,
  target: number | null,
): number | null {
  if (consumed === null || target === null || target <= 0) {
    return null;
  }

  return Math.max(0, Math.min(1, consumed / target));
}

/**
 * Compare two values.
 *
 * The percentage change is `null` when the previous value was zero: a
 * percentage against zero is not a number, and the caller shows the absolute
 * change instead.
 */
export function buildComparison(
  current: number | null,
  previous: number | null,
  against: DashboardComparison["against"],
): DashboardComparison | null {
  if (current === null || previous === null) {
    return null;
  }

  const absoluteChange = current - previous;

  return {
    current,
    previous,
    absoluteChange,
    percentageChange: calculatePercentageChange(current, previous),
    direction: absoluteChange > 0 ? "up" : absoluteChange < 0 ? "down" : "stable",
    against,
  };
}

/**
 * One macro of the nutrition.
 */
export function buildMacro(
  id: DashboardMacro["id"],
  consumed: number | null,
  target: number | null,
): DashboardMacro {
  return { id, consumed, target, progress: calculateProgress(consumed, target) };
}

/**
 * The body progress of the user.
 *
 * The metric is the one the user asked for, when the data supports it. The
 * weight is the default, and the body mass index is the fallback when the
 * user measured the weight but never told the app their height: the chart
 * always shows a metric the data supports, and never a metric the user did
 * not provide.
 */
export function buildBody(input: DashboardEngineInput): DashboardBody {
  const availableMetrics: DashboardBodyMetric[] = [];

  if (input.currentWeightKg !== null) {
    availableMetrics.push("weight");
  }

  if (input.currentWeightKg !== null && input.heightCm !== null) {
    availableMetrics.push("bmi");
  }

  const requested = input.requestedMetric ?? null;

  const metric: DashboardBodyMetric =
    requested && availableMetrics.includes(requested)
      ? requested
      : availableMetrics.includes("weight")
        ? "weight"
        : "bmi";

  /**
   * The current value of every metric of the body.
   *
   * The card of the body shows the weight and the body mass index at the
   * same time, so the engine computes both once.
   */
  const heightMeters = (input.heightCm ?? 0) / 100;
  const bmi =
    input.currentWeightKg !== null && heightMeters > 0
      ? input.currentWeightKg / (heightMeters * heightMeters)
      : null;
  const values = {
    weight: input.currentWeightKg,
    bmi,
  };

  if (metric === "bmi") {
    return {
      metric,
      availableMetrics,
      currentValue: bmi,
      values,
      unit: "kg/m²",
      change: null,
      changePercent: null,
      trend: input.weightTrend,
      series: input.bmiSeries,
      movingAverageSeries: input.weightMovingAverageSeries,
      sampleCount: input.sampleCount,
      dataCompleteness: input.dataCompleteness,
      confidence: input.bodyConfidence,
    };
  }

  return {
    metric,
    availableMetrics,
    currentValue: input.currentWeightKg,
    values,
    unit: "kg",
    change: input.weightChangeKg,
    changePercent: input.weightChangePercent,
    trend: input.weightTrend,
    series: input.weightSeries,
    movingAverageSeries: input.weightMovingAverageSeries,
    sampleCount: input.sampleCount,
    dataCompleteness: input.dataCompleteness,
    confidence: input.bodyConfidence,
  };
}

/**
 * The activity of the user.
 *
 * The steps only exist when a source of steps is connected. Without one, the
 * dashboard says so instead of showing a zero, because a zero would read as
 * "the user did not move today".
 */
export function buildActivity(input: DashboardEngineInput): DashboardActivity {
  return {
    stepGoal: input.stepGoal,
    stepsToday: input.stepsTracked ? input.stepsToday : null,
    stepsTracked: input.stepsTracked,
    sessionsSeries: input.dailySessionsSeries,
    sessionsToday: input.workoutSessionsToday ?? 0,
    previousSessions: input.previousSessionsThisWeek,
    sessionsTrend: input.sessionsTrend,
  };
}

/**
 * The training of the user.
 */
export function buildWorkout(input: DashboardEngineInput): DashboardWorkout {
  const goalMet =
    input.plannedSessionsThisWeek === null
      ? null
      : input.sessionsThisWeek >= input.plannedSessionsThisWeek;

  return {
    sessionsThisWeek: input.sessionsThisWeek,
    minutesThisWeek: input.minutesThisWeek,
    plannedSessionsThisWeek: input.plannedSessionsThisWeek,
    completionRate: input.completionRate,
    previousSessionsThisWeek: input.previousSessionsThisWeek,
    goalMet,
    frequencySeries: input.frequencySeries,
    durationSeries: input.durationSeries,
    confidence: input.workoutConfidence,
  };
}

/**
 * The nutrition of the user.
 */
export function buildNutrition(input: DashboardEngineInput): DashboardNutrition {
  return {
    consumedCalories: input.consumedCaloriesToday,
    calorieTarget: input.calorieTarget,
    remainingCalories:
      input.consumedCaloriesToday !== null && input.calorieTarget !== null
        ? input.calorieTarget - input.consumedCaloriesToday
        : null,
    macros: [
      buildMacro("protein", input.proteinToday, input.proteinTarget),
      buildMacro(
        "carbohydrates",
        input.carbohydratesToday,
        input.carbohydrateTarget,
      ),
      buildMacro("fat", input.fatToday, input.fatTarget),
    ],
    caloriesSeries: input.caloriesSeries,
    proteinSeries: input.proteinSeries,
    calorieAdherence: input.calorieAdherence,
    proteinAdherence: input.proteinAdherence,
    trackedDays: input.trackedDays,
    expectedDays: input.expectedDays,
    confidence: input.nutritionConfidence,
  };
}

/**
 * The activity card of the day.
 */
export function buildActivityCard(
  input: DashboardEngineInput,
): DashboardActivityCard {
  if (!input.stepsTracked) {
    return {
      state: "empty",
      steps: null,
      stepGoal: input.stepGoal,
      stepsTracked: false,
      progress: null,
      comparison: null,
    };
  }

  const steps = input.stepsToday;

  if (steps === null) {
    return {
      state: "insufficient_data",
      steps: null,
      stepGoal: input.stepGoal,
      stepsTracked: true,
      progress: null,
      comparison: null,
    };
  }

  return {
    state: "ready",
    steps,
    stepGoal: input.stepGoal,
    stepsTracked: true,
    progress: calculateProgress(steps, input.stepGoal),
    comparison: buildComparison(steps, input.stepsYesterday, "yesterday"),
  };
}

/**
 * The calories card of the day.
 */
export function buildCaloriesCard(
  input: DashboardEngineInput,
): DashboardCaloriesCard {
  const consumed = input.consumedCaloriesToday;

  if (consumed === null) {
    return {
      state: "empty",
      consumedCalories: null,
      calorieTarget: input.calorieTarget,
      remainingCalories: null,
      progress: null,
      comparison: null,
    };
  }

  return {
    state: "ready",
    consumedCalories: consumed,
    calorieTarget: input.calorieTarget,
    remainingCalories:
      input.calorieTarget === null ? null : input.calorieTarget - consumed,
    progress: calculateProgress(consumed, input.calorieTarget),
    comparison: buildComparison(
      consumed,
      input.consumedCaloriesYesterday,
      "yesterday",
    ),
  };
}

/**
 * The workout card of the day.
 */
export function buildWorkoutCard(
  input: DashboardEngineInput,
): DashboardWorkoutCard {
  const sessions = input.workoutSessionsToday;

  if (sessions === null || sessions === 0) {
    return {
      state: "empty",
      minutes: input.workoutMinutesToday,
      sessions,
      plannedSessions: input.plannedSessionsThisWeek,
      progress: input.completionRate,
      comparison: null,
    };
  }

  return {
    state: "ready",
    minutes: input.workoutMinutesToday,
    sessions,
    plannedSessions: input.plannedSessionsThisWeek,
    progress: input.completionRate,
    comparison: null,
  };
}

/**
 * The nutrition card of the day.
 */
export function buildNutritionCard(
  input: DashboardEngineInput,
): DashboardNutritionCard {
  const macros = [
    buildMacro("protein", input.proteinToday, input.proteinTarget),
    buildMacro(
      "carbohydrates",
      input.carbohydratesToday,
      input.carbohydrateTarget,
    ),
    buildMacro("fat", input.fatToday, input.fatTarget),
  ];

  const known = macros.filter(
    (macro): macro is DashboardMacro & { progress: number } =>
      macro.progress !== null,
  );

  if (known.length === 0) {
    return { state: "empty", progress: null, macros };
  }

  const progress =
    known.reduce((sum, macro) => sum + macro.progress, 0) / known.length;

  return {
    state: "ready",
    progress: Math.max(0, Math.min(1, progress)),
    macros,
  };
}

/**
 * The four cards that describe today.
 */
export function buildToday(input: DashboardEngineInput): DashboardToday {
  return {
    activity: buildActivityCard(input),
    calories: buildCaloriesCard(input),
    workout: buildWorkoutCard(input),
    nutrition: buildNutritionCard(input),
  };
}

/**
 * The daily brief.
 *
 * The brief states what the data shows. It never suggests an action: the
 * action is the job of the recommendations. Every statement carries the
 * numbers it is based on, so the client can write the sentence in the
 * language of the visitor.
 */
export function buildBrief(input: DashboardEngineInput): DashboardBriefItem[] {
  const items: DashboardBriefItem[] = [];

  if (input.recoveryState === "recovery_recommended") {
    items.push({
      kind: "recovery_recommended",
      values: { current: null, unit: null },
    });
  }

  if (
    input.previousSessionsThisWeek !== null &&
    input.sessionsThisWeek !== input.previousSessionsThisWeek
  ) {
    items.push({
      kind:
        input.sessionsThisWeek > input.previousSessionsThisWeek
          ? "workout_consistency_up"
          : "workout_consistency_down",
      values: {
        current: input.sessionsThisWeek,
        previous: input.previousSessionsThisWeek,
        unit: "sessions",
      },
    });
  }

  if (
    input.proteinAdherence !== null &&
    input.proteinAdherence < DASHBOARD_THRESHOLDS.proteinAdherenceMinimum
  ) {
    items.push({
      kind: "protein_below_target",
      values: {
        current: Math.round(input.proteinAdherence * 100),
        target: 100,
        unit: "percent",
      },
    });
  }

  if (
    input.calorieAdherence !== null &&
    input.calorieAdherence < DASHBOARD_THRESHOLDS.calorieAdherenceMinimum
  ) {
    items.push({
      kind: "calorie_drift",
      values: {
        current: Math.round(input.calorieAdherence * 100),
        target: 100,
        unit: "percent",
      },
    });
  }

  if (input.goalProgressPercent !== null && input.goalProgressPercent > 0) {
    items.push({
      kind: "weight_towards_goal",
      values: {
        current: Math.round(input.goalProgressPercent * 100),
        target: 100,
        unit: "percent",
      },
    });
  }

  if (items.length === 0) {
    items.push({ kind: "nothing_logged", values: {} });
  }

  return items;
}

/**
 * The recommended next actions.
 *
 * The actions are chosen by deterministic rules, so the same data always
 * produces the same action. Every action leads to a feature of the app.
 */
export function buildRecommendations(
  input: DashboardEngineInput,
): DashboardRecommendation[] {
  const recommendations: DashboardRecommendation[] = [];

  const proteinRemaining =
    input.proteinTarget !== null && input.proteinToday !== null
      ? input.proteinTarget - input.proteinToday
      : null;

  const todayHasNoWorkout =
    input.workoutSessionsToday === null || input.workoutSessionsToday === 0;

  if (todayHasNoWorkout && input.recoveryState !== "recovery_recommended") {
    recommendations.push({
      id: "start-workout",
      kind: "start_workout",
      route: "coach",
      values: {
        // The sessions that are left in the plan of the week. The value used
        // to be the size of the plan, while the sentence says "left".
        current:
          input.plannedSessionsThisWeek === null
            ? null
            : Math.max(
                0,
                input.plannedSessionsThisWeek - (input.sessionsThisWeek ?? 0),
              ),
        previous: input.sessionsThisWeek,
        unit: "sessions",
      },
    });
  }

  if (
    proteinRemaining !== null &&
    proteinRemaining >= DASHBOARD_THRESHOLDS.proteinRemainingMinimum
  ) {
    recommendations.push({
      id: "add-protein",
      kind: "add_protein",
      route: "nutrition",
      values: { current: Math.round(proteinRemaining), unit: "g" },
    });
  }

  if (input.consumedCaloriesToday === null) {
    recommendations.push({
      id: "log-meal",
      kind: "log_meal",
      route: "nutrition",
      values: { current: null, unit: null },
    });
  }

  recommendations.push({
    id: "ask-coach",
    kind: "ask_coach",
    route: "coach",
    values: {},
  });

  return recommendations;
}

/**
 * The AIVO daily score.
 *
 * The score is a coaching score and never a medical health score. A component
 * that could not be calculated is left out instead of lowering the score: a
 * user who did not log a meal is not a user who ate badly.
 */
export function buildScore(input: DashboardEngineInput): DashboardScore {
  const components: DashboardScoreComponent[] = [];

  if (input.stepsTracked && input.stepGoal !== null && input.stepGoal > 0) {
    components.push({
      id: "activity",
      value: calculateProgress(input.stepsToday, input.stepGoal),
    });
  }

  if (input.workoutSessionsToday !== null && input.plannedSessionsThisWeek !== null) {
    components.push({
      id: "workout",
      value: input.workoutSessionsToday > 0 ? 1 : 0,
    });
  }

  if (input.consumedCaloriesToday !== null && input.calorieTarget !== null) {
    components.push({
      id: "nutrition",
      value: calculateProgress(input.consumedCaloriesToday, input.calorieTarget),
    });
  }

  if (input.sessionsThisWeek > 0) {
    components.push({
      id: "consistency",
      value: input.completionRate ?? 0,
    });
  }

  const known = components.filter(
    (component): component is DashboardScoreComponent & { value: number } =>
      component.value !== null,
  );

  if (known.length === 0) {
    return { score: null, components, state: "insufficient_data" };
  }

  const average =
    known.reduce((sum, component) => sum + component.value, 0) / known.length;

  return {
    score: Math.round(average * 100),
    components,
    state: "ready",
  };
}

/**
 * The state of a widget.
 *
 * A widget that has no data is empty, and a widget that has some data but not
 * enough to show a trend is insufficient. The two are different: one asks the
 * user to do something, the other asks the user to wait.
 */
function widgetState(
  hasData: boolean,
  hasTrend: boolean,
): DashboardWidgetState {
  if (!hasData) {
    return "empty";
  }

  return hasTrend ? "ready" : "insufficient_data";
}

/**
 * The state of every widget of the dashboard.
 */
export function buildWidgetStates(input: DashboardEngineInput): Record<
  DashboardWidgetId,
  DashboardWidgetState
> {
  const today = buildToday(input);

  return {
    brief: input.insights.length > 0 ? "ready" : "empty",
    activity: today.activity.state,
    calories: today.calories.state,
    workout: today.workout.state,
    nutrition: today.nutrition.state,
    goal:
      input.goalProgressPercent === null
        ? "empty"
        : widgetState(true, true),
    body: widgetState(
      input.currentWeightKg !== null,
      input.sampleCount >= 2,
    ),
    insights: input.insights.length > 0 ? "ready" : "empty",
    recommendations: buildRecommendations(input).length > 0 ? "ready" : "empty",
    score: buildScore(input).state === "ready" ? "ready" : "insufficient_data",
  };
}

/**
 * The whole dashboard.
 *
 * The dashboard is partial when at least one widget is missing its data and
 * at least one widget is ready: the screen then shows what it can and marks
 * the rest as missing, instead of hiding the whole screen behind an error.
 */
export function buildDashboard(input: DashboardEngineInput): {
  today: DashboardToday;
  goal: {
    type: GoalAnalysis["type"];
    progressPercent: number | null;
    startWeightKg: number | null;
    currentWeightKg: number | null;
    targetWeightKg: number | null;
    confidence: MetricConfidence;
  };
  body: DashboardBody;
  activity: DashboardActivity;
  workout: DashboardWorkout;
  nutrition: DashboardNutrition;
  brief: DashboardBriefItem[];
  recommendations: DashboardRecommendation[];
  score: DashboardScore;
  widgets: Record<DashboardWidgetId, DashboardWidgetState>;
  state: "loading" | "ready" | "partial" | "empty" | "error";
} {
  const widgets = buildWidgetStates(input);

  // The recommendations are always available, because the coach is always
  // available. They therefore never decide whether the dashboard is empty:
  // only the widgets that carry data do.
  const dataWidgets = (
    Object.keys(widgets) as DashboardWidgetId[]
  ).filter((id) => id !== "recommendations");

  const ready = dataWidgets.filter(
    (id) => widgets[id] === "ready",
  ).length;

  const missing = dataWidgets.filter(
    (id) => widgets[id] === "empty" || widgets[id] === "insufficient_data",
  ).length;

  const state =
    ready === 0
      ? "empty"
      : missing > 0
        ? "partial"
        : "ready";

  return {
    today: buildToday(input),
    goal: {
      type: input.goalType,
      progressPercent: input.goalProgressPercent,
      startWeightKg: null,
      currentWeightKg: input.currentWeightKg,
      targetWeightKg: input.targetWeightKg,
      confidence: input.bodyConfidence,
    },
    body: buildBody(input),
    activity: buildActivity(input),
    workout: buildWorkout(input),
    nutrition: buildNutrition(input),
    brief: buildBrief(input),
    recommendations: buildRecommendations(input),
    score: buildScore(input),
    widgets,
    state,
  };
}

/**
 * The kinds of a brief statement the engine can produce.
 *
 * The list is exported so that the clients and the tests can never fall out
 * of sync with the engine.
 */
export const DASHBOARD_BRIEF_KINDS: DashboardBriefKind[] = [
  "workout_consistency_up",
  "workout_consistency_down",
  "protein_below_target",
  "calorie_drift",
  "weight_towards_goal",
  "recovery_recommended",
  "nothing_logged",
];

/**
 * The kinds of a recommended action the engine can produce.
 */
export const DASHBOARD_RECOMMENDATION_KINDS: DashboardRecommendationKind[] = [
  "start_workout",
  "log_meal",
  "add_protein",
  "ask_coach",
  "review_analysis",
];

/**
 * The features a recommended action leads to.
 */
export const DASHBOARD_ROUTES: DashboardRoute[] = [
  "coach",
  "nutrition",
  "analysis",
];
