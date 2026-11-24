/**
 * Shared dashboard contracts for AIVO.
 *
 * The dashboard is the screen a user sees right after they sign in. It is a
 * report of what the data shows, calculated by the deterministic engine on the
 * server, and the clients only render it.
 *
 * A missing value is always `null`. A value that was never measured must
 * never be reported as `0`, because a zero reads as a measurement.
 */

import type {
  AnalysisInsight,
  AnalysisPeriod,
  ChartSeries,
  GoalAnalysis,
  MetricConfidence,
  RecoveryState,
  TrendDirection,
} from "./analysis";

/** The state of the whole dashboard. */
export type DashboardState = "loading" | "ready" | "partial" | "empty" | "error";

/** The state of one widget of the dashboard. */
export type DashboardWidgetState =
  | "loading"
  | "ready"
  | "empty"
  | "insufficient_data"
  | "error";

/** The widgets of the dashboard. */
export type DashboardWidgetId =
  | "brief"
  | "activity"
  | "calories"
  | "workout"
  | "nutrition"
  | "goal"
  | "body"
  | "insights"
  | "recommendations"
  | "score";

/** What a comparison is measured against. */
export type DashboardComparisonAgainst = "yesterday" | "previous_period";

/**
 * A comparison between the current period and the one before it.
 *
 * The percentage change is `null` when the previous value was zero: a
 * percentage against zero is not a number, and the caller shows the absolute
 * change instead.
 */
export type DashboardComparison = {
  /** The value of the current period. */
  current: number;
  /** The value of the period before. */
  previous: number;
  /** The absolute difference between the two. */
  absoluteChange: number;
  /** The relative difference, in percent. */
  percentageChange: number | null;
  /** The direction of the difference. */
  direction: TrendDirection;
  /** What the comparison is measured against. */
  against: DashboardComparisonAgainst;
};

/** One macro of the nutrition. */
export type DashboardMacro = {
  /** The identifier of the macro. */
  id: "protein" | "carbohydrates" | "fat";
  /** The amount that was consumed, in grams. */
  consumed: number | null;
  /** The target of the day, in grams. */
  target: number | null;
  /** The share of the target that was reached, from 0 to 1. */
  progress: number | null;
};

/** The activity card of the day. */
export type DashboardActivityCard = {
  state: DashboardWidgetState;
  /** The steps of today, or `null` when no source recorded any. */
  steps: number | null;
  /** The daily step target of the plan of the user. */
  stepGoal: number | null;
  /** True when a source of steps is connected. */
  stepsTracked: boolean;
  /** The share of the step target that was reached, from 0 to 1. */
  progress: number | null;
  /** The comparison with yesterday. */
  comparison: DashboardComparison | null;
};

/** The calories card of the day. */
export type DashboardCaloriesCard = {
  state: DashboardWidgetState;
  /** The calories that were consumed today. */
  consumedCalories: number | null;
  /** The calorie target of the day. */
  calorieTarget: number | null;
  /** The calories that are left today. */
  remainingCalories: number | null;
  /** The share of the target that was reached, from 0 to 1. */
  progress: number | null;
  /** The comparison with yesterday. */
  comparison: DashboardComparison | null;
};

/** The workout card of the day. */
export type DashboardWorkoutCard = {
  state: DashboardWidgetState;
  /** The minutes that were trained today. */
  minutes: number | null;
  /** The sessions that were completed today. */
  sessions: number | null;
  /** The sessions that were planned for the week. */
  plannedSessions: number | null;
  /** The share of the plan that was completed, from 0 to 1. */
  progress: number | null;
  /** The comparison with yesterday. */
  comparison: DashboardComparison | null;
};

/** The nutrition card of the day. */
export type DashboardNutritionCard = {
  state: DashboardWidgetState;
  /** The share of the macros that were reached, from 0 to 1. */
  progress: number | null;
  /** The macros of the day. */
  macros: DashboardMacro[];
};

/** The four cards that describe today. */
export type DashboardToday = {
  activity: DashboardActivityCard;
  calories: DashboardCaloriesCard;
  workout: DashboardWorkoutCard;
  nutrition: DashboardNutritionCard;
};

/** The progress towards the goal of the user. */
export type DashboardGoal = {
  /** The kind of the goal. */
  type: GoalAnalysis["type"];
  /** The progress towards the goal, from 0 to 1. */
  progressPercent: number | null;
  /** The weight the goal started from, in kilograms. */
  startWeightKg: number | null;
  /** The current weight, in kilograms. */
  currentWeightKg: number | null;
  /** The weight the goal aims for, in kilograms. */
  targetWeightKg: number | null;
  confidence: MetricConfidence;
};

/** The metrics of the body the dashboard can chart. */
export type DashboardBodyMetric = "weight" | "bmi";

/** The body progress of the user. */
export type DashboardBody = {
  /** The metric the chart shows. */
  metric: DashboardBodyMetric;
  /** The metrics the user has data for. */
  availableMetrics: DashboardBodyMetric[];
  /** The current value of the metric. */
  currentValue: number | null;
  /**
   * The current value of every metric of the body.
   *
   * The card of the body shows the weight and the body mass index at the
   * same time, so the screen never has to ask the server twice to know
   * both.
   */
  values: {
    /** The current weight, in kilograms. */
    weight: number | null;
    /** The current body mass index. */
    bmi: number | null;
  };
  /** The unit of the metric. */
  unit: string;
  /** The change of the metric over the period. */
  change: number | null;
  /** The change of the metric over the period, in percent. */
  changePercent: number | null;
  /** The trend of the metric. */
  trend: TrendDirection;
  /** The raw values of the period, as a chart series. */
  series: ChartSeries;
  /** The seven day moving average of the metric, as a chart series. */
  movingAverageSeries: ChartSeries;
  /** The number of measurements of the period. */
  sampleCount: number;
  /** The share of the days of the period that carry a measurement. */
  dataCompleteness: number;
  confidence: MetricConfidence;
};

/** The activity of the user over the period. */
export type DashboardActivity = {
  /** The daily step target of the plan of the user. */
  stepGoal: number | null;
  /** The steps of today, or `null` when no source recorded any. */
  stepsToday: number | null;
  /** True when a source of steps is connected. */
  stepsTracked: boolean;
  /** The number of sessions of every day of the period. */
  sessionsSeries: ChartSeries;
  /** The number of sessions of today. */
  sessionsToday: number;
  /** The number of sessions of the period before. */
  previousSessions: number | null;
  /** The trend of the number of sessions. */
  sessionsTrend: TrendDirection;
};

/** The training of the user over the period. */
export type DashboardWorkout = {
  /** The number of sessions of the week. */
  sessionsThisWeek: number;
  /** The minutes that were trained during the week. */
  minutesThisWeek: number;
  /** The number of sessions that were planned for the week. */
  plannedSessionsThisWeek: number | null;
  /** The share of the plan of the week that was completed, from 0 to 1. */
  completionRate: number | null;
  /** The number of sessions of the week before. */
  previousSessionsThisWeek: number | null;
  /** True when the plan of the week was completed. */
  goalMet: boolean | null;
  /** The number of sessions of every week of the period. */
  frequencySeries: ChartSeries;
  /** The minutes of every day of the period. */
  durationSeries: ChartSeries;
  confidence: MetricConfidence;
};

/** The nutrition of the user over the period. */
export type DashboardNutrition = {
  /** The calories that were consumed today. */
  consumedCalories: number | null;
  /** The calorie target of the day. */
  calorieTarget: number | null;
  /** The calories that are left today. */
  remainingCalories: number | null;
  /** The macros of the day. */
  macros: DashboardMacro[];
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
  confidence: MetricConfidence;
};

/** The kind of a statement of the daily brief. */
export type DashboardBriefKind =
  | "workout_consistency_up"
  | "workout_consistency_down"
  | "protein_below_target"
  | "calorie_drift"
  | "weight_towards_goal"
  | "recovery_recommended"
  | "nothing_logged";

/** The numbers a statement of the brief is based on. */
export type DashboardBriefValues = {
  current?: number | null;
  previous?: number | null;
  target?: number | null;
  unit?: string | null;
};

/**
 * One statement of the daily brief.
 *
 * The brief carries the kind of the statement and the numbers it is based on,
 * never a sentence: the clients write the sentence in the language of the
 * visitor.
 */
export type DashboardBriefItem = {
  kind: DashboardBriefKind;
  values: DashboardBriefValues;
};

/** The features a recommended action leads to. */
export type DashboardRoute = "coach" | "nutrition" | "analysis";

/**
 * The kinds of the next action of the day.
 *
 * The kind is what the clients localize: the server sends the kind and the
 * numbers the action is based on, never a sentence.
 */
export type NextActionKind =
  | "complete_mission"
  | "start_workout"
  | "log_meal"
  | "add_protein"
  | "log_weight"
  | "ask_coach"
  | "day_complete";

/**
 * The next action of the day.
 *
 * The action is the single thing the user should do next. The engine chooses
 * it, so the two clients always show the same one and the user never has to
 * pick between nine equal cards.
 *
 * The action carries the kind and the numbers it is based on, never a
 * sentence and never a route: the client turns the kind into a title, a
 * reason and a button, and into the address the button opens.
 */
export type NextAction = {
  /** The kind of the action. */
  kind: NextActionKind;
  /**
   * The route the action opens, as a path of the app.
   *
   * The path is built by the server from the shared route tree, so a deep
   * link of one client opens the same screen of the other.
   */
  href: string;
  /** The numbers the action is based on. */
  values: DashboardBriefValues;
  /**
   * The identifier of the thing the action acts on: the mission, the
   * activity or the meal. `null` when the action opens a screen instead of
   * one thing.
   */
  targetId: string | null;
};

/** The kinds of a recommended action. */
export type DashboardRecommendationKind =
  | "start_workout"
  | "log_meal"
  | "add_protein"
  | "ask_coach"
  | "review_analysis";

/**
 * A recommended next action.
 *
 * The action carries the kind of the action and the numbers it is based on,
 * so the client can write the title, the reason and the label of the button
 * in the language of the visitor.
 */
export type DashboardRecommendation = {
  id: string;
  kind: DashboardRecommendationKind;
  /** The feature the action leads to. */
  route: DashboardRoute;
  /** The numbers the action is based on. */
  values: DashboardBriefValues;
};

/** The components of the AIVO daily score. */
export type DashboardScoreComponentId =
  | "activity"
  | "workout"
  | "nutrition"
  | "consistency";

/** One component of the AIVO daily score. */
export type DashboardScoreComponent = {
  id: DashboardScoreComponentId;
  /** The value of the component, from 0 to 1, or `null` when it is missing. */
  value: number | null;
};

/**
 * The AIVO daily score.
 *
 * The score is a coaching score, never a medical health score. A component
 * that could not be calculated is left out instead of lowering the score.
 */
export type DashboardScore = {
  /** The score of the day, from 0 to 100. */
  score: number | null;
  /** The components that shaped the score. */
  components: DashboardScoreComponent[];
  /** The state of the score. */
  state: "ready" | "insufficient_data";
};

/** The response of `GET /dashboard`. */
export type DashboardResponse = {
  /** The local date of the dashboard, as `YYYY-MM-DD`. */
  date: string;
  /** The period the charts cover. */
  period: AnalysisPeriod;
  /** The first day of the period, as `YYYY-MM-DD`. */
  from: string;
  /** The last day of the period, as `YYYY-MM-DD`. */
  to: string;
  /** The state of the dashboard. */
  state: DashboardState;
  /** The state of every widget of the dashboard. */
  widgets: Record<DashboardWidgetId, DashboardWidgetState>;
  /** The cards that describe today. */
  today: DashboardToday;
  /** The progress towards the goal. */
  goal: DashboardGoal;
  /** The body progress. */
  body: DashboardBody;
  /** The activity of the period. */
  activity: DashboardActivity;
  /** The training of the period. */
  workout: DashboardWorkout;
  /** The nutrition of the period. */
  nutrition: DashboardNutrition;
  /** The daily brief. */
  brief: DashboardBriefItem[];
  /** The most important insights of the period. */
  insights: AnalysisInsight[];
  /** The recommended next actions. */
  recommendations: DashboardRecommendation[];
  /**
   * The single thing the user should do next.
   *
   * `null` when the engine has nothing to propose, which happens when the
   * day carries no plan at all.
   */
  nextAction: NextAction | null;
  /** The AIVO daily score. */
  score: DashboardScore;
  /** The state of the recovery of the user. */
  recoveryState: RecoveryState;
  /** The moment the dashboard was calculated. */
  updatedAt: string;
};

/**
 * Stable, public dashboard error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `DASHBOARD_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type DashboardErrorCode =
  | "INVALID_REQUEST"
  | "DASHBOARD_NO_DATA"
  | "DASHBOARD_INTERNAL_ERROR";
