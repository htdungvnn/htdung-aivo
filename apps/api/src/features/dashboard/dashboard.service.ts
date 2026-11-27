import {
  buildDashboard,
  buildInsights,
  buildNextAction,
  buildWeightTrend,
  calculateBodyAnalytics,
  calculateGoalAnalytics,
  calculateNutritionAnalytics,
  calculateRecoveryAnalytics,
  calculateWorkoutAnalytics,
  countDays,
  enumerateDays,
  momentWindow,
  prepareSeries,
  previousRange,
  resolvePeriod,
  startOfWeek,
  toLocalDateKey,
  topInsights,
  type DailyNutritionInput,
  type DashboardEngineInput,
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
  ChartSeries,
  DailyMission,
  DashboardBodyMetric,
  DashboardResponse,
  Goal,
  ScheduleItem,
} from "@aivo/types";
import {
  DEFAULT_DASHBOARD_PERIOD,
  dashboardQuerySchema,
  type DashboardQueryInput,
} from "@aivo/validation";

import type {
  BodyRepository,
  CoachRepository,
  DailyMissionRow,
  InitialPlanRow,
  MealRow,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
  ScheduleItemRow,
  ScheduleRepository,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../../db/types";

import type { DashboardConfig } from "./dashboard.config";
import { groupExercisesBySession } from "../coach/exercises-by-session";

/**
 * The dependencies of the dashboard service.
 *
 * The dashboard feature never owns primary data: it reads the measurements of
 * the body feature, the profile and the plan of the onboarding feature, the
 * meals of the nutrition feature and the sessions of the coach feature.
 */
export type DashboardServiceDependencies = {
  bodyRepository: BodyRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  /** The missions of the day, used to propose the next action. */
  missionRepository: MissionRepository;
  /** The activities of the day, used to propose the next action. */
  scheduleRepository: ScheduleRepository;
  config: DashboardConfig;
  /** The moment the service considers to be now. */
  now: () => Date;
};

/**
 * The period of a dashboard, as the request asked for it.
 */
export type DashboardRequest = {
  period: DashboardResponse["period"];
  timeZone: string;
  /**
   * The metric of the body the chart shows.
   *
   * The request is a wish: the service falls back to the metric the data of
   * the user supports.
   */
  bodyMetric?: DashboardBodyMetric | undefined;
};

/**
 * The service of the dashboard.
 *
 * The dashboard is the screen a user opens right after they sign in, so it
 * answers everything in a single request. The service reads the source data
 * of the owning domains once, hands it to the deterministic engine of
 * `@aivo/analytics` and maps the result onto the contract of the clients.
 *
 * The service never asks a model for a number. The brief and the
 * recommendations are deterministic, so the screen never waits for a model.
 */
export class DashboardService {
  private readonly bodyRepository: BodyRepository;
  private readonly onboardingRepository: OnboardingRepository;
  private readonly nutritionRepository: NutritionRepository;
  private readonly coachRepository: CoachRepository;
  private readonly missionRepository: MissionRepository;
  private readonly scheduleRepository: ScheduleRepository;
  private readonly config: DashboardConfig;
  private readonly now: () => Date;

  constructor(dependencies: DashboardServiceDependencies) {
    this.bodyRepository = dependencies.bodyRepository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.missionRepository = dependencies.missionRepository;
    this.scheduleRepository = dependencies.scheduleRepository;
    this.config = dependencies.config;
    this.now = dependencies.now;
  }

  /**
   * Read the request of the dashboard endpoint.
   *
   * The request is validated before any data is read, so an invalid query
   * never reaches the database.
   */
  parseRequest(
    query: Record<string, string | undefined>,
  ): DashboardRequest {
    const parsed = dashboardQuerySchema.safeParse(query);

    if (!parsed.success) {
      throw new DashboardRequestError(
        parsed.error.issues[0]?.message ?? "The query is invalid.",
      );
    }

    const input: DashboardQueryInput = parsed.data;

    return {
      period: input.period ?? DEFAULT_DASHBOARD_PERIOD,
      timeZone: input.tz ?? this.config.defaultTimeZone,
      bodyMetric: input.bodyMetric,
    };
  }

  /**
   * The dashboard of a user.
   */
  async getDashboard(
    userId: string,
    request: DashboardRequest,
  ): Promise<DashboardResponse> {
    const now = this.now();
    const timeZone = request.timeZone;

    const range = resolvePeriod(request.period, now, timeZone);
    const previous = previousRange(range);
    const today = range.to;

    const profile = await this.onboardingRepository.findProfile(userId);
    const plan = await this.onboardingRepository.findInitialPlan(userId);

    // Only the measurements of the window are read: the period of the
    // request and the period before it, which the trend compares. The
    // history of a user is never scanned to answer one request.
    const measurementWindow = momentWindow(previous.from, range.to);
    const measurements = await this.bodyRepository.listMeasurements(
      userId,
      measurementWindow.from,
      measurementWindow.to,
      null,
    );

    const weightMeasurements = measurements
      .map((measurement) => this.toWeightMeasurement(measurement, timeZone))
      .filter(
        (measurement): measurement is WeightMeasurement => measurement !== null,
      )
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

    const weightTrend = buildWeightTrend(
      currentWeights.map((measurement) => measurement.weightKg),
      previousWeights.map((measurement) => measurement.weightKg),
    );

    const goal = calculateGoalAnalytics(
      body,
      this.resolveGoalType(profile?.data.primaryGoal),
      {
        startWeightKg: this.resolveGoalStartWeight(
          profile?.data.weightKg ?? null,
          measurements,
        ),
      },
    );

    // The meals are read for the window of the period and of the previous
    // one, not for the whole history: a dashboard used to read every meal the
    // user ever logged before it answered.
    const mealsWindow = momentWindow(previous.from, range.to);
    const meals = await this.nutritionRepository.listMealsBetween(
      userId,
      mealsWindow.from,
      mealsWindow.to,
    );
    const mealsPerDay = this.aggregateMealsPerDay(meals, timeZone);

    const nutritionPlan = plan?.data.nutrition ?? null;

    const nutrition = calculateNutritionAnalytics({
      days: mealsPerDay.filter(
        (day) => day.date >= range.from && day.date <= range.to,
      ),
      targetCalories: nutritionPlan?.dailyCalories ?? null,
      targetProteinGrams: nutritionPlan?.proteinGrams ?? null,
      expectedDays: countDays(range.from, range.to),
    });

    const sessions = await this.readSessions(
      userId,
      previous.from,
      range.to,
      timeZone,
    );

    const currentSessions = sessions.filter(
      (session) => session.date >= range.from,
    );

    const weekStart = startOfWeek(today);
    const previousWeekStart = startOfWeek(previous.to);

    const sessionsThisWeek = sessions.filter(
      (session) => session.date >= weekStart && session.date <= today,
    );

    const previousSessionsThisWeek = sessions.filter(
      (session) =>
        session.date >= previousWeekStart && session.date < weekStart,
    ).length;

    const plannedSessionsThisWeek = plan?.data.training.daysPerWeek ?? null;

    const workout = calculateWorkoutAnalytics({
      sessions: currentSessions.map((session) => session.workout),
      plannedSessions: plannedSessionsThisWeek,
      previousCompletedSessions: previousSessionsThisWeek,
      muscleLoad: this.resolveMuscleLoad(currentSessions),
      expectedDays: countDays(range.from, range.to),
    });

    const recovery = calculateRecoveryAnalytics(
      {
        sessions: currentSessions.map((session) => session.recovery),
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

    const insights = topInsights(
      buildInsights({
        currentWeightKg: body.currentWeightKg,
        weightChangeKg: body.weightChangeKg,
        weightTrend: weightTrend.direction,
        goalProgress: goal.progressPercent,
        calorieAdherence: nutrition.calorieAdherence,
        proteinAdherence: nutrition.proteinAdherence,
        completedSessions: workout.completedSessions,
        previousCompletedSessions: previousSessionsThisWeek,
        movementQuality: null,
        movementTrend: "insufficient_data",
        recoveryState: recovery.state,
        createdAt: now.toISOString(),
      }),
      this.config.insightLimit,
    );

    const input = this.buildEngineInput({
      now,
      request,
      today,
      range,
      previous,
      plan,
      heightCm: profile?.data.heightCm ?? null,
      timeZone,
      measurements,
      body,
      weightTrend: weightTrend.direction,
      goal,
      nutrition,
      workout,
      recovery,
      insights,
      mealsPerDay,
      sessions,
      sessionsThisWeek,
      previousSessionsThisWeek,
      plannedSessionsThisWeek,
    });

    const dashboard = buildDashboard(input);

    const nextAction = await this.resolveNextAction({
      userId,
      date: today,
      timeZone,
      meals,
      proteinTarget: nutritionPlan?.proteinGrams ?? null,
    });

    return {
      date: today,
      period: request.period,
      from: range.from,
      to: range.to,
      state: dashboard.state,
      widgets: dashboard.widgets,
      today: dashboard.today,
      goal: dashboard.goal,
      body: dashboard.body,
      activity: dashboard.activity,
      workout: dashboard.workout,
      nutrition: dashboard.nutrition,
      brief: dashboard.brief,
      insights,
      recommendations: dashboard.recommendations,
      nextAction,
      score: dashboard.score,
      recoveryState: recovery.state,
      updatedAt: now.toISOString(),
    };
  }

  /**
   * The single thing the user should do next.
   *
   * The engine needs the missions of the day and the activities of the
   * schedule. Both are read here, and both are read in parallel, because the
   * screen waits for them.
   */
  private async resolveNextAction(context: {
    userId: string;
    date: string;
    timeZone: string;
    meals: MealRow[];
    proteinTarget: number | null;
  }): Promise<DashboardResponse["nextAction"]> {
    const [missionRows, scheduleRows] = await Promise.all([
      this.missionRepository.listMissions(context.userId, context.date),
      this.scheduleRepository.listItems(context.userId, context.date),
    ]);

    const missions = missionRows.map((row) => this.toMission(row));
    const scheduleItems = scheduleRows.map((row) => this.toScheduleItem(row));

    const mealsOfToday = context.meals.filter((meal) => {
      const moment = new Date(meal.consumedAt);

      return (
        !Number.isNaN(moment.getTime()) &&
        toLocalDateKey(moment, context.timeZone) === context.date
      );
    });

    const proteinToday = mealsOfToday.reduce(
      (total, meal) => total + meal.nutrition.protein,
      0,
    );

    const proteinRemaining =
      context.proteinTarget !== null
        ? context.proteinTarget - proteinToday
        : null;

    return buildNextAction({
      missions,
      scheduleItems,
      loggedMealCount: mealsOfToday.length,
      proteinRemainingGrams: proteinRemaining,
    });
  }

  /**
   * A mission of the day, as the engine of the next action reads it.
   */
  private toMission(row: DailyMissionRow): DailyMission {
    return {
      id: row.id,
      date: row.date,
      kind: row.kind,
      type: row.type,
      target: row.target,
      currentValue: row.currentValue,
      unit: row.unit,
      difficulty: row.difficulty,
      xpReward: row.xpReward,
      status: row.status,
      source: row.source,
      manual: row.manual,
      completedAt: row.completedAt,
    };
  }

  /**
   * An activity of the day, as the engine of the next action reads it.
   */
  private toScheduleItem(row: ScheduleItemRow): ScheduleItem {
    return {
      id: row.id,
      userId: row.userId,
      date: row.date,
      type: row.type,
      titleKey: row.titleKey,
      title: row.title,
      description: row.description,
      startTime: row.startTime,
      endTime: row.endTime,
      durationMinutes: row.durationMinutes,
      priority: row.priority,
      status: row.status,
      source: row.source,
      relatedEntityId: row.relatedEntityId,
      isLocked: row.isLocked,
      reason: row.reason,
      explanation: row.explanation,
      metadata: row.metadata,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Build the input of the dashboard engine.
   */
  private buildEngineInput(context: {
    now: Date;
    request: DashboardRequest;
    today: string;
    range: { from: string; to: string };
    previous: { from: string; to: string };
    plan: InitialPlanRow | null;
    heightCm: number | null;
    timeZone: string;
    measurements: { weightKg: number; measuredAt: string }[];
    body: ReturnType<typeof calculateBodyAnalytics>;
    weightTrend: DashboardEngineInput["weightTrend"];
    goal: ReturnType<typeof calculateGoalAnalytics>;
    nutrition: ReturnType<typeof calculateNutritionAnalytics>;
    workout: ReturnType<typeof calculateWorkoutAnalytics>;
    recovery: ReturnType<typeof calculateRecoveryAnalytics>;
    insights: AnalysisInsight[];
    mealsPerDay: DailyNutritionInput[];
    sessions: SessionContext[];
    sessionsThisWeek: SessionContext[];
    previousSessionsThisWeek: number;
    plannedSessionsThisWeek: number | null;
  }): DashboardEngineInput {
    const {
      now,
      request,
      today,
      range,
      previous,
      plan,
      heightCm,
      timeZone,
      measurements,
      body,
      weightTrend,
      goal,
      nutrition,
      workout,
      recovery,
      insights,
      mealsPerDay,
      sessions,
      sessionsThisWeek,
      previousSessionsThisWeek,
      plannedSessionsThisWeek,
    } = context;

    const nutritionPlan = plan?.data.nutrition ?? null;

    const todayNutrition =
      mealsPerDay.find((day) => day.date === today) ?? null;
    const yesterdayNutrition =
      mealsPerDay.find((day) => day.date === previous.to) ?? null;

    const todaySessions = sessions.filter((session) => session.date === today);

    const stepGoal = plan?.data.movement.dailySteps ?? null;

    /**
     * The steps of the user.
     *
     * AIVO has no source of steps yet: neither a pedometer nor a connection
     * to a health platform is connected. The dashboard therefore reports the
     * step goal of the plan and never a number of steps, because a zero
     * would read as "the user did not move today".
     */
    const stepsTracked = false;

    const days = enumerateDays(range.from, range.to);

    const dailySessionsSeries: ChartSeries = {
      id: "activity.sessions",
      labelKey: "engineCopy.series.workout.sessions",
      unit: "sessions",
      points: days.map((date) => ({
        timestamp: date,
        value: sessions.filter((session) => session.date === date).length,
      })),
    };

    const durationSeries: ChartSeries = {
      id: "workout.duration",
      labelKey: "engineCopy.series.workout.duration",
      unit: "min",
      points: days.map((date) => ({
        timestamp: date,
        value: this.minutesOfDay(sessions, date),
      })),
    };

    const frequencySeries: ChartSeries = {
      id: "workout.sessions_week",
      labelKey: "engineCopy.series.workout.sessions_week",
      unit: "sessions",
      points: days
        .filter((date) => date === startOfWeek(date))
        .map((date) => ({
          timestamp: date,
          value: sessions.filter(
            (session) => session.date >= date && session.date < this.nextWeek(date),
          ).length,
        })),
    };

    return {
      date: today,
      currentWeightKg: body.currentWeightKg,
      previousWeightKg: this.weightOfDay(measurements, previous.to, timeZone),
      targetWeightKg: goal.targetWeightKg,
      goalType: goal.type,
      goalProgressPercent: goal.progressPercent,
      heightCm,
      weightSeries: prepareSeries(body.weightSeries, request.period),
      weightMovingAverageSeries: prepareSeries(
        body.weightMovingAverageSeries,
        request.period,
      ),
      bmiSeries: prepareSeries(body.bmiSeries, request.period),
      requestedMetric: request.bodyMetric,
      weightChangeKg: body.weightChangeKg,
      weightChangePercent: body.weightChangePercent,
      weightTrend,
      sampleCount: body.sampleCount,
      dataCompleteness: body.dataCompleteness,
      bodyConfidence: body.confidence,
      stepGoal,
      stepsTracked,
      stepsToday: null,
      stepsYesterday: null,
      consumedCaloriesToday: todayNutrition?.calories ?? null,
      consumedCaloriesYesterday: yesterdayNutrition?.calories ?? null,
      calorieTarget: nutritionPlan?.dailyCalories ?? null,
      proteinToday: todayNutrition?.proteinGrams ?? null,
      proteinTarget: nutritionPlan?.proteinGrams ?? null,
      carbohydratesToday: todayNutrition?.carbohydrateGrams ?? null,
      carbohydrateTarget: nutritionPlan?.carbohydrateGrams ?? null,
      fatToday: todayNutrition?.fatGrams ?? null,
      fatTarget: nutritionPlan?.fatGrams ?? null,
      workoutMinutesToday:
        todaySessions.length > 0 ? this.minutesOfDay(sessions, today) : null,
      workoutSessionsToday: todaySessions.length,
      sessionsThisWeek: sessionsThisWeek.length,
      minutesThisWeek: sessionsThisWeek.reduce(
        (total, session) => total + session.workout.durationSeconds / 60,
        0,
      ),
      plannedSessionsThisWeek,
      previousSessionsThisWeek,
      frequencySeries,
      durationSeries,
      dailySessionsSeries,
      completionRate: workout.completionRate,
      sessionsTrend: workout.frequencyTrend.direction,
      workoutConfidence: workout.confidence,
      caloriesSeries: prepareSeries(nutrition.caloriesSeries, request.period),
      proteinSeries: prepareSeries(nutrition.proteinSeries, request.period),
      calorieAdherence: nutrition.calorieAdherence,
      proteinAdherence: nutrition.proteinAdherence,
      trackedDays: nutrition.trackedDays,
      expectedDays: nutrition.expectedDays,
      nutritionConfidence: nutrition.confidence,
      recoveryState: recovery.state,
      insights,
      updatedAt: now.toISOString(),
    };
  }

  /**
   * The first day of the week after a day.
   */
  private nextWeek(date: string): string {
    const days = 7;

    return new Date(
      Date.parse(`${date}T00:00:00Z`) + days * 86_400_000,
    )
      .toISOString()
      .slice(0, 10);
  }

  /**
   * The minutes the user trained on a day.
   */
  private minutesOfDay(sessions: SessionContext[], date: string): number {
    return sessions
      .filter((session) => session.date === date)
      .reduce(
        (total, session) => total + session.workout.durationSeconds / 60,
        0,
      );
  }

  /**
   * The weight the user measured on a day.
   *
   * The last measurement of the day counts: it is the freshest one.
   */
  private weightOfDay(
    measurements: { weightKg: number; measuredAt: string }[],
    date: string,
    timeZone: string,
  ): number | null {
    const day = measurements
      .filter(
        (measurement) =>
          toLocalDateKey(new Date(measurement.measuredAt), timeZone) === date,
      )
      .sort((left, right) => left.measuredAt.localeCompare(right.measuredAt));

    return day[day.length - 1]?.weightKg ?? null;
  }

  /**
   * The weight measurements of the user, as the engine reads them.
   */
  private toWeightMeasurement(
    measurement: { weightKg: number; measuredAt: string },
    timeZone: string,
  ): WeightMeasurement | null {
    const moment = new Date(measurement.measuredAt);

    if (Number.isNaN(moment.getTime())) {
      return null;
    }

    return {
      date: toLocalDateKey(moment, timeZone),
      weightKg: measurement.weightKg,
      recordedAt: moment.getTime(),
    };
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
      {
        calories: number;
        protein: number;
        carbohydrates: number;
        fat: number;
      }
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
    // per session: a dashboard of a month used to run a query per session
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
            ? (durationMinutes * row.perceivedExertion) /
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
  private hoursSinceLastSession(sessions: SessionContext[]): number | null {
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
   * weight, the oldest measurement is the start instead.
   */
  private resolveGoalStartWeight(
    onboardingWeightKg: number | null,
    measurements: { weightKg: number; measuredAt: string }[],
  ): number | null {
    if (onboardingWeightKg !== null) {
      return onboardingWeightKg;
    }

    const oldest = measurements[measurements.length - 1];

    if (!oldest) {
      return null;
    }

    const moment = new Date(oldest.measuredAt);

    if (Number.isNaN(moment.getTime())) {
      return null;
    }

    return oldest.weightKg;
  }

  /**
   * The kind of the goal of the user.
   */
  private resolveGoalType(goal: Goal | undefined): GoalAnalysisType {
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
}

/**
 * The kind of the goal of the user.
 */
type GoalAnalysisType = "weight_loss" | "weight_gain" | "maintain" | "unknown";

/**
 * A session, with the two shapes the engine reads it in.
 */
type SessionContext = {
  row: WorkoutSessionRow;
  exercises: WorkoutExerciseRow[];
  date: string;
  workout: WorkoutSessionInput;
  recovery: RecoverySessionInput;
};

/**
 * The error of an invalid request.
 *
 * The service throws it before it reads any data, so an invalid query never
 * reaches the database.
 */
export class DashboardRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DashboardRequestError";
  }
}
