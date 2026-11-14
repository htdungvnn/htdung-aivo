/**
 * The deterministic analysis engine of AIVO.
 *
 * The package holds every formula of the analysis: the body metrics, the
 * nutrition metrics, the workout metrics, the movement metrics, the recovery
 * estimate, the trend engine, the insight engine and the aggregation of the
 * charts.
 *
 * Everything here is pure and testable without a database, without a network
 * and without a clock. The API reads the source data of the owning domains
 * and calls these functions; the clients only render what the API returns.
 */

export {
  addDays,
  countDays,
  dateKeyToUtc,
  enumerateDays,
  previousRange,
  rangeFromStart,
  resolvePeriod,
  startOfWeek,
  toLocalDateKey,
  toLocalTimestamp,
  weekLabel,
  type DateKey,
  type DateRange,
} from "./period";

export {
  average,
  calculateDataCompleteness,
  calculatePercentageChange,
  confidenceForSamples,
  detectTrend,
  DEFAULT_TREND_CONFIG,
  type TrendConfig,
} from "./trends";

export {
  buildWeightTrend,
  calculateBmi,
  calculateBodyAnalytics,
  calculateGoalAnalytics,
  calculateMovingAverage,
  calculateWeightChange,
  calculateWeightGoalProgress,
  confidenceForCompleteness,
  latestMeasurementPerDay,
  WEIGHT_TREND_CONFIG,
  type BodyAnalyticsInput,
  type BodyAnalyticsResult,
  type WeightMeasurement,
} from "./body";

export {
  calculateAdherence,
  calculateCalorieBalance,
  calculateNutritionAnalytics,
  calculateTargetAdherence,
  confidenceForNutrition,
  mean,
  CALORIE_ADHERENCE_TOLERANCE,
  type DailyNutritionInput,
  type NutritionAnalyticsInput,
  type NutritionAnalyticsResult,
} from "./nutrition";

export {
  calculateTrainingVolume,
  calculateWorkoutAnalytics,
  calculateWorkoutCompletion,
  confidenceForWorkouts,
  countPerDay,
  countPerWeek,
  loadOfSession,
  SESSION_FREQUENCY_TREND_CONFIG,
  type WorkoutAnalyticsInput,
  type WorkoutAnalyticsResult,
  type WorkoutSessionInput,
} from "./workout";

export {
  aggregateFormIssues,
  calculateMovementAnalytics,
  calculateSessionQuality,
  calculateValidRepRate,
  compareFormIssues,
  confidenceForMovement,
  FORM_ISSUE_TREND_CONFIG,
  FORM_ISSUE_TREND_SESSIONS,
  MOVEMENT_QUALITY_TREND_CONFIG,
  type MovementAnalyticsInput,
  type MovementAnalyticsResult,
  type MovementExerciseInput,
  type MovementSessionInput,
} from "./movement";

export {
  buildRecoveryTimeline,
  calculateMuscleRecovery,
  calculateRecoveryAnalytics,
  calculateRecoveryScore,
  confidenceForRecovery,
  recentSessionLoad,
  recoveryStateForMuscle,
  recoveryStateForScore,
  RECOVERY_STATE_THRESHOLDS,
  RECOVERY_WINDOW_HOURS,
  type RecoveryAnalyticsInput,
  type RecoveryAnalyticsResult,
  type RecoverySessionInput,
} from "./recovery";

export {
  buildInsight,
  buildInsights,
  INSIGHT_PRIORITIES,
  INSIGHT_THRESHOLDS,
  OVERVIEW_INSIGHT_LIMIT,
  sortInsights,
  topInsights,
  type InsightEngineInput,
  type InsightInput,
  type InsightTrend,
} from "./insights";

export {
  aggregateSeries,
  bucketKey,
  buildChartSummary,
  computeYDomain,
  downsample,
  MAX_CHART_POINTS,
  PERIOD_RESOLUTION,
  prepareSeries,
  type ChartResolution,
} from "./charts";

export {
  buildActivity,
  buildActivityCard,
  buildBody,
  buildBrief,
  buildCaloriesCard,
  buildComparison,
  buildDashboard,
  buildMacro,
  buildNutrition,
  buildNutritionCard,
  buildRecommendations,
  buildScore,
  buildToday,
  buildWidgetStates,
  buildWorkout,
  buildWorkoutCard,
  calculateProgress,
  DASHBOARD_BRIEF_KINDS,
  DASHBOARD_RECOMMENDATION_KINDS,
  DASHBOARD_ROUTES,
  DASHBOARD_THRESHOLDS,
  type DashboardEngineInput,
} from "./dashboard";