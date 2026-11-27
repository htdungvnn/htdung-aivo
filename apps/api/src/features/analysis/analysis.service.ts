import {
  buildInsights,
  buildWeightTrend,
  calculateBodyAnalytics,
  calculateGoalAnalytics,
  calculateMovementAnalytics,
  calculateNutritionAnalytics,
  calculateRecoveryAnalytics,
  calculateWorkoutAnalytics,
  countDays,
  enumerateDays,
  momentWindow,
  previousRange,
  rangeFromStart,
  resolvePeriod,
  toLocalDateKey,
  toLocalTimestamp,
  topInsights,
  type DailyNutritionInput,
  type MovementExerciseInput,
  type MovementSessionInput,
  type RecoverySessionInput,
  type WeightMeasurement,
  type WorkoutSessionInput,
} from "@aivo/analytics";
import {
  accumulateMuscleLoad,
  estimateExerciseLoad,
} from "@aivo/coach-content";
import type {
  AnalysisInsight,
  AnalysisMealPhoto,
  AnalysisOverview,
  AnalysisPeriod,
  BodyAnalysis,
  GoalAnalysis,
  Goal,
  MovementAnalysis,
  NutritionAnalysis,
  OnboardingProfile,
  RecoveryAnalysis,
  WorkoutAnalysis,
} from "@aivo/types";
import {
  DEFAULT_ANALYSIS_PERIOD,
  analysisQuerySchema,
  type AnalysisQueryInput,
} from "@aivo/validation";

import type {
  BodyRepository,
  CoachRepository,
  InitialPlanRow,
  MealRow,
  NutritionRepository,
  OnboardingRepository,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../../db/types";

import type { AnalysisConfig } from "./analysis.config";
import type { FeatureGuard } from "../billing/billing.guard";
import { groupExercisesBySession } from "../coach/exercises-by-session";

/**
 * The dependencies of the analysis service.
 *
 * The analysis feature never owns primary data: it reads the measurements of
 * the body feature, the profile of the onboarding feature, the meals of the
 * nutrition feature and the sessions of the coach feature.
 */
export type AnalysisServiceDependencies = {
  bodyRepository: BodyRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  config: AnalysisConfig;
  /** The moment the service considers to be now. */
  now: () => Date;
  /**
   * The guard of the paid features.
   *
   * The guard bounds the history a plan may read. It is optional so that the
   * service stays usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * The period of an analysis, as the request asked for it.
 */
export type AnalysisRequest = {
  period: AnalysisPeriod;
  from: string | null;
  to: string | null;
  timeZone: string;
};

/**
 * The service of the analysis.
 *
 * Every number the service returns comes from the deterministic engine of
 * `@aivo/analytics`. The service reads the source data of the owning
 * domains, hands it to the engine and maps the result onto the contracts of
 * the clients.
 */
export class AnalysisService {
  private readonly bodyRepository: BodyRepository;
  private readonly onboardingRepository: OnboardingRepository;
  private readonly nutritionRepository: NutritionRepository;
  private readonly coachRepository: CoachRepository;
  private readonly config: AnalysisConfig;
  private readonly now: () => Date;
  private readonly guard: FeatureGuard | null;

  constructor(dependencies: AnalysisServiceDependencies) {
    this.bodyRepository = dependencies.bodyRepository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.config = dependencies.config;
    this.now = dependencies.now;
    this.guard = dependencies.guard ?? null;
  }

  /**
   * Read the request of an analysis endpoint.
   *
   * A named period and an explicit range are mutually exclusive, and the
   * schema refuses a request that carries both.
   */
  parseRequest(query: Record<string, string | undefined>): AnalysisRequest {
    const parsed = analysisQuerySchema.safeParse(query);

    if (!parsed.success) {
      throw new AnalysisRequestError(
        parsed.error.issues[0]?.message ?? "The query is invalid.",
      );
    }

    const input: AnalysisQueryInput = parsed.data;

    return {
      period: input.period ?? DEFAULT_ANALYSIS_PERIOD,
      from: input.from ?? null,
      to: input.to ?? null,
      timeZone: input.tz ?? this.config.defaultTimeZone,
    };
  }

  /**
   * The overview of the analysis of a user.
   */
  async getOverview(
    userId: string,
    request: AnalysisRequest,
  ): Promise<AnalysisOverview> {
    const context = await this.buildContext(userId, request);

    const insights = this.buildInsights(context);

    return {
      period: request.period,
      from: context.range.from,
      to: context.range.to,
      body: context.body,
      goal: context.goal,
      nutrition: context.nutrition,
      workout: context.workout,
      movement: context.movement,
      recovery: context.recovery,
      insights: topInsights(
        insights,
        this.config.overviewInsightLimit,
      ),
    };
  }

  /**
   * The body analytics of a user.
   */
  async getBody(
    userId: string,
    request: AnalysisRequest,
  ): Promise<{
    period: AnalysisPeriod;
    from: string;
    to: string;
    body: BodyAnalysis;
    goal: GoalAnalysis;
  }> {
    const context = await this.buildContext(userId, request);

    return {
      period: request.period,
      from: context.range.from,
      to: context.range.to,
      body: context.body,
      goal: context.goal,
    };
  }

  /**
   * The nutrition analytics of a user.
   */
  async getNutrition(
    userId: string,
    request: AnalysisRequest,
  ): Promise<{
    period: AnalysisPeriod;
    from: string;
    to: string;
    nutrition: NutritionAnalysis;
  }> {
    const context = await this.buildContext(userId, request);

    return {
      period: request.period,
      from: context.range.from,
      to: context.range.to,
      nutrition: context.nutrition,
    };
  }

  /**
   * The workout analytics of a user.
   */
  async getWorkout(
    userId: string,
    request: AnalysisRequest,
  ): Promise<{
    period: AnalysisPeriod;
    from: string;
    to: string;
    workout: WorkoutAnalysis;
  }> {
    const context = await this.buildContext(userId, request);

    return {
      period: request.period,
      from: context.range.from,
      to: context.range.to,
      workout: context.workout,
    };
  }

  /**
   * The movement analytics of a user.
   */
  async getMovement(
    userId: string,
    request: AnalysisRequest,
  ): Promise<{
    period: AnalysisPeriod;
    from: string;
    to: string;
    movement: MovementAnalysis;
  }> {
    const context = await this.buildContext(userId, request);

    return {
      period: request.period,
      from: context.range.from,
      to: context.range.to,
      movement: context.movement,
    };
  }

  /**
   * The recovery analytics of a user.
   */
  async getRecovery(
    userId: string,
    request: AnalysisRequest,
  ): Promise<{
    period: AnalysisPeriod;
    from: string;
    to: string;
    recovery: RecoveryAnalysis;
  }> {
    const context = await this.buildContext(userId, request);

    return {
      period: request.period,
      from: context.range.from,
      to: context.range.to,
      recovery: context.recovery,
    };
  }

  /**
   * The insights of a period.
   */
  async getInsights(
    userId: string,
    request: AnalysisRequest,
  ): Promise<{
    period: AnalysisPeriod;
    from: string;
    to: string;
    insights: AnalysisInsight[];
  }> {
    const context = await this.buildContext(userId, request);

    return {
      period: request.period,
      from: context.range.from,
      to: context.range.to,
      insights: this.buildInsights(context),
    };
  }

  /**
   * Build the insights of the context.
   */
  private buildInsights(context: AnalysisContext): AnalysisInsight[] {
    return buildInsights({
      currentWeightKg: context.body.currentWeightKg,
      weightChangeKg: context.body.weightChangeKg,
      weightTrend: context.body.weightTrend.direction,
      goalProgress: context.goal.progressPercent,
      calorieAdherence: context.nutrition.calorieAdherence,
      proteinAdherence: context.nutrition.proteinAdherence,
      completedSessions: context.workout.completedSessions,
      previousCompletedSessions: context.workout.previousCompletedSessions,
      movementQuality: context.movement.quality,
      movementTrend: context.movement.qualityTrend.direction,
      recoveryState: context.recovery.state,
      createdAt: this.now().toISOString(),
    });
  }

  /**
   * Read the source data of the user and calculate every domain.
   */
  private async buildContext(
    userId: string,
    request: AnalysisRequest,
  ): Promise<AnalysisContext> {
    const now = this.now();
    const timeZone = request.timeZone;

    const profile = await this.onboardingRepository.findProfile(userId);
    const plan = await this.onboardingRepository.findInitialPlan(userId);

    const oldest = await this.bodyRepository.findOldestMeasurement(userId);
    const firstDate = oldest
      ? toLocalDateKey(new Date(oldest.measuredAt), timeZone)
      : null;

    const range = await this.resolveRange(userId, request, timeZone, now, firstDate);
    const previous = previousRange(range);

    // Only the measurements of the window are read: the period of the
    // request and the period before it, which the trend compares. The
    // history of a user is never scanned to answer one request.
    const window = momentWindow(previous.from, range.to);
    const measurements = await this.bodyRepository.listMeasurements(
      userId,
      window.from,
      window.to,
      null,
    );

    const weightMeasurements = measurements
      .map((measurement) => this.toWeightMeasurement(measurement, timeZone))
      .filter((measurement): measurement is WeightMeasurement => measurement !== null)
      .filter(
        (measurement) =>
          measurement.date >= previous.from && measurement.date <= range.to,
      );

    const currentWeights = weightMeasurements.filter(
      (measurement) => measurement.date >= range.from,
    );
    const previousWeights = weightMeasurements.filter(
      (measurement) =>
        measurement.date >= previous.from && measurement.date <= previous.to,
    );

    const body = calculateBodyAnalytics({
      measurements: currentWeights,
      heightCm: profile?.data.heightCm ?? null,
      targetWeightKg: profile?.data.targetWeightKg ?? null,
      expectedDays: countDays(range.from, range.to),
    });

    const goal = calculateGoalAnalytics(body, this.resolveGoalType(profile?.data.primaryGoal), {
      startWeightKg: this.resolveGoalStartWeight(
        profile?.data.weightKg ?? null,
        oldest,
      ),
    });

    const nutrition = await this.buildNutrition(userId, range, timeZone, plan);
    const sessions = await this.readSessions(
      userId,
      previous.from,
      range.to,
      timeZone,
    );

    const workout = calculateWorkoutAnalytics({
      sessions: sessions.map((session) => session.workout),
      plannedSessions: this.resolvePlannedSessions(plan, range),
      previousCompletedSessions: sessions.filter(
        (session) => session.workout.date <= previous.to,
      ).length,
      muscleLoad: this.resolveMuscleLoad(sessions),
      expectedDays: countDays(range.from, range.to),
    });

    const movement = calculateMovementAnalytics({
      sessions: sessions
        .filter((session) => session.workout.date >= range.from)
        .map((session) => session.movement),
      previousSessions: sessions
        .filter((session) => session.workout.date <= previous.to)
        .map((session) => session.movement),
    });

    const recovery = calculateRecoveryAnalytics(
      {
        sessions: sessions
          .filter((session) => session.workout.date >= range.from)
          .map((session) => session.recovery),
        hoursSinceLastSession: this.hoursSinceLastSession(sessions),
        soreness: null,
        energy: null,
        sleepHours: null,
        proteinRemainingGrams: null,
        caloriesRemaining: null,
        expectedDays: countDays(range.from, range.to),
      },
      enumerateDays(range.from, range.to),
    );

    return {
      range,
      body: {
        ...body,
        weightTrend: buildWeightTrend(
          currentWeights.map((measurement) => measurement.weightKg),
          previousWeights.map((measurement) => measurement.weightKg),
        ),
      },
      goal,
      nutrition,
      workout,
      movement,
      recovery,
    };
  }

  /**
   * The range of the period of the request.
   */
  private async resolveRange(
    userId: string,
    request: AnalysisRequest,
    timeZone: string,
    now: Date,
    firstDate: string | null,
  ): Promise<{ from: string; to: string }> {
    const earliest = await this.earliestAllowedDate(userId, timeZone, now);

    if (request.from && request.to) {
      return {
        from: request.from < earliest ? earliest : request.from,
        to: request.to,
      };
    }

    const resolved = resolvePeriod(request.period, now, timeZone);

    if (request.period !== "all") {
      return {
        from: resolved.from < earliest ? earliest : resolved.from,
        to: resolved.to,
      };
    }

    // The whole history starts on the first day the user has data for.
    if (!firstDate) {
      return resolved;
    }

    const range = rangeFromStart(resolved, firstDate);

    return {
      from: range.from < earliest ? earliest : range.from,
      to: range.to,
    };
  }

  /**
   * The first day a plan may read.
   *
   * The Free plan reads the last seven days, the Plus plan reads a year and
   * the Pro plan reads the whole history. The bound is applied on the server,
   * so a client never reads more than its plan allows.
   */
  private async earliestAllowedDate(
    userId: string,
    timeZone: string,
    now: Date,
  ): Promise<string> {
    const today = toLocalDateKey(now, timeZone);
    const historyDays = this.guard
      ? await this.guard.historyDays(userId)
      : null;

    if (historyDays === null) {
      // The Pro plan reads the whole history.
      return "0001-01-01";
    }

    const start = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
      ) - (historyDays - 1) * 86_400_000,
    );

    const earliest = start.toISOString().slice(0, 10);

    return earliest < today ? earliest : today;
  }

  /**
   * The weight measurements of the user, as the engine reads them.
   */
  private toWeightMeasurement(
    measurement: {
      weightKg: number;
      measuredAt: string;
    },
    timeZone: string,
  ): WeightMeasurement | null {
    const moment = new Date(measurement.measuredAt);

    if (Number.isNaN(moment.getTime())) {
      return null;
    }

    return {
      date: toLocalDateKey(moment, timeZone),
      weightKg: measurement.weightKg,
      recordedAt: toLocalTimestamp(moment, timeZone),
    };
  }

  /**
   * The nutrition analytics of a period.
   */
  private async buildNutrition(
    userId: string,
    range: { from: string; to: string },
    timeZone: string,
    plan: InitialPlanRow | null,
  ): Promise<NutritionAnalysis> {
    // The meals are read for the window of the period, not for the whole
    // history: an analysis of a month used to read every meal the user ever
    // logged before it answered.
    const window = momentWindow(range.from, range.to);
    const meals = await this.nutritionRepository.listMealsBetween(
      userId,
      window.from,
      window.to,
    );

    const days = this.aggregateMealsPerDay(meals, timeZone).filter(
      (day) => day.date >= range.from && day.date <= range.to,
    );

    const nutritionPlan = plan?.data.nutrition ?? null;

    const analytics = calculateNutritionAnalytics({
      days,
      targetCalories: nutritionPlan?.dailyCalories ?? null,
      targetProteinGrams: nutritionPlan?.proteinGrams ?? null,
      expectedDays: countDays(range.from, range.to),
    });

    return {
      ...analytics,
      mealPhotos: await this.mealPhotos(meals, range, timeZone),
    };
  }

  /**
   * The meals of the period that have a photo.
   *
   * A meal without a photo, and a meal of a plan that does not carry the
   * feature, are not in the list: only a scanned meal has one.
   */
  private async mealPhotos(
    meals: MealRow[],
    range: { from: string; to: string },
    timeZone: string,
  ): Promise<AnalysisMealPhoto[]> {
    const candidates = meals.filter((meal) => {
      if (!meal.photoKey) {
        return false;
      }

      const moment = new Date(meal.consumedAt);

      if (Number.isNaN(moment.getTime())) {
        return false;
      }

      const date = toLocalDateKey(moment, timeZone);
      return date >= range.from && date <= range.to;
    });

    if (candidates.length === 0) {
      return [];
    }

    const names = await this.nutritionRepository.listFirstMealFoodNames(
      candidates.map((meal) => meal.id),
    );

    return candidates
      .map((meal) => {
        const moment = new Date(meal.consumedAt);

        return {
          mealId: meal.id,
          date: toLocalDateKey(moment, timeZone),
          type: meal.type,
          name: names.get(meal.id) ?? "",
          calories: meal.nutrition.calories,
          aiCalories: meal.aiNutrition?.calories ?? null,
        };
      })
      .sort((left, right) => right.date.localeCompare(left.date));
  }

  /**
   * The nutrition of every day that carries meals.
   */
  private aggregateMealsPerDay(
    meals: MealRow[],
    timeZone: string,
  ): DailyNutritionInput[] {
    const byDay = new Map<
      string,
      { calories: number; protein: number; carbohydrates: number; fat: number }
    >();

    for (const meal of meals) {
      const moment = new Date(meal.consumedAt);

      if (Number.isNaN(moment.getTime())) {
        continue;
      }

      const date = toLocalDateKey(moment, timeZone);
      const existing = byDay.get(date) ?? {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
      };

      byDay.set(date, {
        calories: existing.calories + meal.nutrition.calories,
        protein: existing.protein + meal.nutrition.protein,
        carbohydrates: existing.carbohydrates + meal.nutrition.carbohydrates,
        fat: existing.fat + meal.nutrition.fat,
      });
    }

    return [...byDay.entries()]
      .map(([date, totals]) => ({
        date,
        calories: totals.calories,
        proteinGrams: totals.protein,
        carbohydrateGrams: totals.carbohydrates,
        fatGrams: totals.fat,
      }))
      .sort((left, right) => left.date.localeCompare(right.date));
  }

  /**
   * The sessions of the user, as the engine reads them.
   */
  private async readSessions(
    userId: string,
    from: string,
    to: string,
    timeZone: string,
  ): Promise<SessionContext[]> {
    const rows = await this.coachRepository.listSessions(userId, from, to);

    // The exercises of every session are read in one query, not one query
    // per session: an analysis of a month used to run a query per session
    // before it answered.
    const exercisesBySession = groupExercisesBySession(
      await this.coachRepository.listExercisesForSessions(
        rows.map((row) => row.id),
      ),
    );

    const sessions: SessionContext[] = [];

    for (const row of rows) {
      const moment = new Date(row.completedAt);

      if (Number.isNaN(moment.getTime())) {
        continue;
      }

      const date = toLocalDateKey(moment, timeZone);
      const exercises = exercisesBySession.get(row.id) ?? [];

      sessions.push({
        row,
        exercises,
        date,
        workout: this.toWorkoutSession(row, date),
        movement: this.toMovementSession(row, exercises, date),
        recovery: this.toRecoverySession(row, exercises, date),
      });
    }

    return sessions.sort((left, right) => left.date.localeCompare(right.date));
  }

  /**
   * A session, as the workout analytics read it.
   */
  private toWorkoutSession(
    row: WorkoutSessionRow,
    date: string,
  ): WorkoutSessionInput {
    return {
      id: row.id,
      date,
      durationSeconds: row.durationSeconds,
      perceivedExertion: row.perceivedExertion,
      validReps: row.summary.validReps,
      detectedReps: row.summary.totalReps,
    };
  }

  /**
   * A session, as the movement analytics read it.
   */
  private toMovementSession(
    row: WorkoutSessionRow,
    exercises: WorkoutExerciseRow[],
    date: string,
  ): MovementSessionInput {
    return {
      id: row.id,
      date,
      exercises: exercises.map(
        (exercise): MovementExerciseInput => ({
          exerciseId: exercise.exerciseId,
          detectedReps: exercise.detectedReps,
          validReps: exercise.validReps,
          averageRepDurationMs: exercise.averageRepDurationMs,
          minimumAngle: exercise.minimumAngle,
          maximumAngle: exercise.maximumAngle,
          formIssues: exercise.formIssues,
        }),
      ),
    };
  }

  /**
   * A session, as the recovery analytics read it.
   */
  private toRecoverySession(
    row: WorkoutSessionRow,
    exercises: WorkoutExerciseRow[],
    date: string,
  ): RecoverySessionInput {
    const durationMinutes = row.durationSeconds / 60;

    const load =
      row.perceivedExertion !== null
        ? durationMinutes * row.perceivedExertion
        : exercises.reduce(
            (total, exercise) =>
              total +
              estimateExerciseLoad(
                exercise.validReps,
                exercise.averageRepDurationMs,
              ),
            0,
          );

    const muscleLoad = accumulateMuscleLoad(
      exercises.map((exercise) => ({
        exerciseId: exercise.exerciseId,
        load:
          row.perceivedExertion !== null
            ? durationMinutes * row.perceivedExertion /
              Math.max(exercises.length, 1)
            : estimateExerciseLoad(
                exercise.validReps,
                exercise.averageRepDurationMs,
              ),
      })),
    );

    return {
      id: row.id,
      date,
      load,
      muscleLoad: Object.entries(muscleLoad).map(([muscleGroup, value]) => ({
        muscleGroup,
        load: value,
      })),
    };
  }

  /**
   * The load of every muscle group of the period.
   */
  private resolveMuscleLoad(
    sessions: SessionContext[],
  ): { muscleGroup: string; load: number }[] {
    const totals = new Map<string, number>();

    for (const session of sessions) {
      for (const muscle of session.recovery.muscleLoad) {
        totals.set(
          muscle.muscleGroup,
          (totals.get(muscle.muscleGroup) ?? 0) + muscle.load,
        );
      }
    }

    return [...totals.entries()].map(([muscleGroup, load]) => ({
      muscleGroup,
      load,
    }));
  }

  /**
   * The hours since the last session of the user.
   */
  private hoursSinceLastSession(
    sessions: SessionContext[],
  ): number | null {
    const last = sessions[sessions.length - 1];

    if (!last) {
      return null;
    }

    const hours =
      (this.now().getTime() - new Date(last.row.completedAt).getTime()) /
      3_600_000;

    return Number.isFinite(hours) && hours >= 0 ? hours : null;
  }

  /**
   * The weight the goal started from.
   *
   * The goal began when the user filled in the onboarding, so the weight they
   * typed then is the start of the goal. When the onboarding carries no
   * weight, the oldest measurement is the start instead: a goal without a
   * start has no progress to show.
   *
   * The oldest measurement is read on its own, because the read of the
   * window of the request does not contain it.
   */
  private resolveGoalStartWeight(
    onboardingWeightKg: number | null,
    oldestMeasurement: { weightKg: number } | null,
  ): number | null {
    if (onboardingWeightKg !== null) {
      return onboardingWeightKg;
    }

    return oldestMeasurement?.weightKg ?? null;
  }

  /**
   * The kind of the goal of the user.
   */
  private resolveGoalType(
    goal: Goal | undefined,
  ): GoalAnalysis["type"] {
    switch (goal) {
      case "LOSE_FAT":
        return "weight_loss";
      case "BUILD_MUSCLE":
        return "weight_gain";
      case "MAINTAIN_HEALTH":
        return "maintain";
      default:
        return "unknown";
    }
  }

  /**
   * The number of sessions that were planned in the period.
   */
  private resolvePlannedSessions(
    plan: InitialPlanRow | null,
    range: { from: string; to: string },
  ): number | null {
    const daysPerWeek = plan?.data.training.daysPerWeek ?? null;

    if (daysPerWeek === null || daysPerWeek <= 0) {
      return null;
    }

    const weeks = countDays(range.from, range.to) / 7;

    return Math.round(daysPerWeek * weeks);
  }
}

/**
 * The context of an analysis, as the engine reads it.
 */
type AnalysisContext = {
  range: { from: string; to: string };
  body: BodyAnalysis;
  goal: GoalAnalysis;
  nutrition: NutritionAnalysis;
  workout: WorkoutAnalysis;
  movement: MovementAnalysis;
  recovery: RecoveryAnalysis;
};

/**
 * A session, with the three shapes the engine reads it in.
 */
type SessionContext = {
  row: WorkoutSessionRow;
  exercises: WorkoutExerciseRow[];
  date: string;
  workout: WorkoutSessionInput;
  movement: MovementSessionInput;
  recovery: RecoverySessionInput;
};

/**
 * The error of an invalid request.
 *
 * The service throws it before it reads any data, so an invalid query never
 * reaches the database.
 */
export class AnalysisRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnalysisRequestError";
  }
}
