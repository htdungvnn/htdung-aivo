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
  momentWindow,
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
  acwrPenaltyOf,
  ACWR_CAUTION_THRESHOLD,
  ACWR_PENALTY_MAX,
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
  acwrState,
  ACWR_STATES,
  ACUTE_WINDOW_DAYS,
  calculateLoadAnalytics,
  calculateMonotony,
  CHRONIC_WINDOW_DAYS,
  type AcwrState,
  type LoadAnalytics,
  type LoadDayInput,
} from "./load-analytics";

export {
  ACTIVITY_FACTORS,
  basalMetabolicRate,
  ENERGY_PER_KILOGRAM_KG,
  expectedWeightChangePerWeek,
  FAT_SHARE_OF_CALORIES,
  GOAL_CALORIE_ADJUSTMENTS,
  GOAL_PROTEIN_PER_KG,
  nutritionTarget,
  RECALIBRATION_ADAPTATION_TOLERANCE_KG,
  RECALIBRATION_MINIMUM_CHANGE_KG,
  RECALIBRATION_MINIMUM_DAYS,
  RECALIBRATION_STEP,
  recalibrateTarget,
  totalDailyEnergyExpenditure,
  weightChangePerWeek,
  type EnergyProfile,
  type EnergyNutritionTarget,
  type RecalibrationInput,
  type RecalibrationResult,
  type WeightSample,
} from "./energy";

export {
  buildHealthSnapshot,
  snapshotLoadOf,
  snapshotRecoveryOf,
  SNAPSHOT_RECOVERY_THRESHOLDS,
  type HealthSnapshotInput,
} from "./snapshot";

export { bodyStateMessage } from "./body-state";

export {
  buildProgram,
  canPerform,
  EQUIPMENT_OF_EXERCISE,
  EXPERIENCE_FOCUS,
  GOAL_FOCUS,
  scoreTemplate,
  selectTemplate,
  sessionFromProgramDay,
  substituteExercise,
  type ExerciseRequirement,
  type TemplateSelectionInput,
} from "./program";

export {
  buildWeeklyLoad,
  buildWeeklyProgression,
  type WeeklySlotOutcome,
} from "./weekly-report";

export {
  defaultDifficultyFor,
  DELOAD_PERIOD_WEEKS,
  DELOAD_VOLUME_SHARE,
  effectiveReps,
  estimatedOneRepMax,
  estimatedOneRepMaxBrzycki,
  isDeloadWeek,
  nextReps,
  nextWeekPrescription,
  rateOfPerceivedExertion,
  repsInReserve,
  setDifficulty,
  tempoFactor,
  trainingMax,
  workingWeight,
  type SetDifficultyInput,
  type SlotOutcome,
  type SlotProgression,
} from "./strength";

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
  buildNextAction,
  NEXT_ACTION_PATHS,
  type NextActionInput,
} from "./next-action";

export {
  currentMealSlot,
  DAY_MEAL_SLOTS,
  hourInTimeZone,
  remainingMealSlots,
  type MealSlotInput,
} from "./meal-slot";

export {
  dayOfPlan,
  mealPlanDayState,
  type MealPlanDaySummary,
} from "./meal-plan-state";

export {
  scheduleDayProgress,
  type ScheduleDayProgress,
} from "./schedule-summary";

export {
  mealPlanSummary,
  type MealPlanSummary,
  type PlanProgress,
} from "./meal-plan-summary";

export {
  recentFoods,
  RECENT_FOODS_LIMIT,
  type RecentFood,
} from "./recent-foods";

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
export {
  buildStreakCalendar,
  DAILY_GOAL_BONUS_XP,
  dailyGoalGap,
  type DailyGoalGap,
  DAILY_GOAL_SHARE,
  EMPTY_STREAK,
  evaluateMissions,
  FREEZE_EVERY_SUCCESSFUL_DAYS,
  generateMissions,
  levelForXp,
  LEVEL_THRESHOLDS,
  MAX_STREAK_FREEZES,
  MINIMUM_DAILY_XP,
  MISSION_BUDGET,
  MISSION_RULES,
  MISSION_XP,
  missionId,
  PERFECT_DAY_BONUS_XP,
  settleDay,
  STREAK_MILESTONES,
  streakMilestones,
  summarizeProgress,
  type DayOutcome,
  type MissionGenerationInput,
  type MissionObservationInput,
  type MissionRule,
  type StreakState,
} from "./missions";

export {
  buildDayPlan,
  detectConflicts,
  distributeTrainingDays,
  findAvailableSlot,
  formatScheduleTime,
  parseScheduleTime,
  preferredWindow,
  replacementRecoveryItem,
  resolveConflicts,
  scheduleItemId,
  SCHEDULE_HYDRATION_COUNT,
  SCHEDULE_HYDRATION_MINUTES,
  SCHEDULE_LOW_RECOVERY_SHARE,
  SCHEDULE_MEAL_MINUTES,
  SCHEDULE_MINIMUM_SESSION_MINUTES,
  SCHEDULE_RECOVERY_MINUTES,
  SCHEDULE_WALK_MINUTES,
  SCHEDULE_WIND_DOWN_MINUTES,
  settleMissedItems,
  summarizeScheduleDay,
  summarizeScheduleWeek,
  weekdayOf,
  weekDays,
  type ScheduleConflictMove,
  type ScheduleConflictResolution,
  type ScheduleConflictResolutionInput,
  type ScheduleDayInput,
  type SchedulePlanItem,
  type ScheduleRecoveryState,
  type ScheduleWeekDistribution,
  type ScheduleWeekInput,
} from "./schedule";

export {
  coversRemainingCalories,
  dayEnergyBalance,
  REMAINING_CALORIES_FIT_TOLERANCE,
  MEAL_SLOT_MINIMUM_SHARE,
  MEAL_SLOT_SHARE,
  meetsSlotMinimum,
  nextMealOption,
  planDayMeals,
  remainingEnergy,
  slotTargets,
  type EnergyTarget,
  type MealOption,
  type MealSlot,
} from "./meal-suggestion";

export {
  ACTIVITY_MET,
  caloriesBurned,
  selectSessionExercises,
  sessionCalories,
  sessionFocusOf,
  SESSION_EXERCISES,
  swapExercise,
  WARM_UP_MINUTES,
  type MuscleFamily,
  type PlannedExercise,
  type PlannedWarmUp,
  type SessionExercise,
  type SessionFocus,
  type SessionPlan,
  type SessionRecovery,
} from "./workout-plan";

export {
  buildWeeklyBody,
  buildWeeklyContent,
  buildWeeklyFocus,
  buildWeeklyGoal,
  buildWeeklyHighlight,
  buildWeeklyImprovement,
  buildWeeklyInsights,
  buildWeeklyNutrition,
  buildWeeklyOverview,
  buildWeeklyReport,
  buildWeeklyScore,
  buildWeeklyTrends,
  buildWeeklyWorkout,
  countDaysReachingProteinTarget,
  countDaysWithinCalorieTarget,
  isFullDepth,
  previousWeekRange,
  resolveWeekRange,
  WEEK_DAYS,
  WEEKLY_INSIGHT_PRIORITIES,
  WEEKLY_SCORE_WEIGHTS,
  weeklyReportWeekdays,
  weeklyTrendState,
  type WeeklyBodyMeasurement,
  type WeeklyMissionDay,
  type WeeklyNutritionDay,
  type WeeklyReportEngineInput,
  type WeeklySessionInput,
} from "./weekly-report";

export {
  exerciseTargetMuscles,
  MINIMUM_TARGET_SHARE,
  TARGET_MUSCLE_COUNT,
} from "./exercise-guide";
