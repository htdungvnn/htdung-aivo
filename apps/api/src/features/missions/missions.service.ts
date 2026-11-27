import {
  addDays,
  EMPTY_STREAK,
  enumerateDays,
  evaluateMissions,
  generateMissions,
  levelForXp,
  momentWindow,
  settleDay,
  streakMilestones,
  summarizeProgress,
  dailyGoalGap,
  toLocalDateKey,
  type MissionGenerationInput,
  type MissionObservationInput,
  type StreakState,
} from "@aivo/analytics";
import type {
  DailyMission,
  DailyProgress,
  Goal,
  LevelInfo,
  MissionKind,
  StreakCalendarResponse,
  StreakDay,
  StreakMilestone,
  StreakSummary,
  UserStreak,
} from "@aivo/types";
import {
  missionsCalendarQuerySchema,
  missionsQuerySchema,
  type MissionsCalendarQueryInput,
  type MissionsQueryInput,
} from "@aivo/validation";

import type {
  BodyRepository,
  CoachRepository,
  DailyMissionRow,
  DailyProgressRow,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
  UserStreakRow,
} from "../../db/types";

import type { MissionsConfig } from "./missions.config";
import { MissionsError } from "./missions.errors";

/**
 * The dependencies of the missions service.
 *
 * The missions feature never owns primary data: it reads the meals of the
 * nutrition feature, the sessions of the coach feature, the measurements of
 * the body feature and the profile and the plan of the onboarding feature.
 */
export type MissionsServiceDependencies = {
  repository: MissionRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  bodyRepository: BodyRepository;
  config: MissionsConfig;
  /** The moment the service considers to be now. */
  now: () => Date;
};

/**
 * The request of the missions of the day.
 */
export type MissionsRequest = {
  timeZone: string;
};

/**
 * The request of the calendar of the streak.
 */
export type MissionsCalendarRequest = {
  timeZone: string;
  /** The first month of the calendar, as `YYYY-MM`. */
  month: string | null;
};

/**
 * The error of an invalid request of the missions feature.
 *
 * The routes catch it and answer with a 400 before any data is read.
 */
export class MissionsRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissionsRequestError";
  }
}

/**
 * The service of the daily missions and the streak.
 *
 * The service generates the missions of a day from the plan of the user,
 * evaluates them against the data the user recorded, settles the days that
 * ended and maps the result onto the contracts of the clients.
 *
 * The service never asks a model for a number. The AI may explain a
 * mission, but it never awards XP, never completes a mission and never
 * changes a streak.
 */
export class MissionsService {
  private readonly repository: MissionRepository;
  private readonly onboardingRepository: OnboardingRepository;
  private readonly nutritionRepository: NutritionRepository;
  private readonly coachRepository: CoachRepository;
  private readonly bodyRepository: BodyRepository;
  private readonly config: MissionsConfig;
  private readonly now: () => Date;

  constructor(dependencies: MissionsServiceDependencies) {
    this.repository = dependencies.repository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.bodyRepository = dependencies.bodyRepository;
    this.config = dependencies.config;
    this.now = dependencies.now;
  }

  /**
   * Read the request of the endpoint of the missions of the day.
   */
  parseRequest(query: Record<string, string | undefined>): MissionsRequest {
    const parsed = missionsQuerySchema.safeParse(query);

    if (!parsed.success) {
      throw new MissionsRequestError(
        parsed.error.issues[0]?.message ?? "The query is invalid.",
      );
    }

    const input: MissionsQueryInput = parsed.data;

    return {
      timeZone: input.tz ?? this.config.defaultTimeZone,
    };
  }

  /**
   * Read the request of the endpoint of the calendar.
   */
  parseCalendarRequest(
    query: Record<string, string | undefined>,
  ): MissionsCalendarRequest {
    const parsed = missionsCalendarQuerySchema.safeParse(query);

    if (!parsed.success) {
      throw new MissionsRequestError(
        parsed.error.issues[0]?.message ?? "The query is invalid.",
      );
    }

    const input: MissionsCalendarQueryInput = parsed.data;

    return {
      timeZone: input.tz ?? this.config.defaultTimeZone,
      month: input.month ?? null,
    };
  }

  /**
   * The missions of the day of the user.
   *
   * The service settles the days that ended before it answers, so the streak
   * of the user is always up to date even when they did not open the app for
   * a few days.
   */
  async getToday(
    userId: string,
    request: MissionsRequest,
  ): Promise<{
    date: string;
    missions: DailyMission[];
    progress: DailyProgress;
    streak: StreakSummary;
    settled: boolean;
    updatedAt: string;
  }> {
    const now = this.now();
    const today = toLocalDateKey(now, request.timeZone);

    const settled = await this.settleEndedDays(userId, request.timeZone, today);

    const day = await this.prepareDay(userId, today, request.timeZone);

    return {
      date: today,
      missions: day.missions,
      progress: day.progress,
      streak: await this.readStreakSummary(userId),
      settled,
      updatedAt: now.toISOString(),
    };
  }

  /**
   * The calendar of the streak of the user.
   */
  async getCalendar(
    userId: string,
    request: MissionsCalendarRequest,
  ): Promise<StreakCalendarResponse> {
    const now = this.now();
    const today = toLocalDateKey(now, request.timeZone);

    await this.settleEndedDays(userId, request.timeZone, today);

    const month = request.month ?? today.slice(0, 7);
    const first = `${month}-01`;
    const last = this.lastDayOfMonth(month);

    const from = addDays(first, -this.config.calendarMonthsBack * 30);
    const to = last > today ? today : last;

    const rows = await this.repository.listProgressBetween(userId, from, to);

    const progressByDate = new Map<string, DailyProgress>(
      rows.map((row) => [row.date, this.toProgress(row)]),
    );

    const days: StreakDay[] = enumerateDays(from, to).map((date) =>
      this.toStreakDay(date, progressByDate.get(date), today),
    );

    return {
      from,
      to,
      days,
      streak: await this.readStreakSummary(userId),
    };
  }

  /**
   * The streak of the user.
   */
  async getStreak(userId: string): Promise<StreakSummary> {
    return this.readStreakSummary(userId);
  }

  /**
   * Complete a mission by hand.
   *
   * Only a mission the user can complete by hand is completed: a mission a
   * platform verifies is never completed by a click, so a user cannot claim
   * a step count they never walked.
   */
  async completeMission(
    userId: string,
    missionId: string,
    timeZone: string,
  ): Promise<{
    mission: DailyMission;
    progress: DailyProgress;
    streak: StreakSummary;
  }> {
    const row = await this.repository.findMission(userId, missionId);

    if (!row) {
      return this.failMissionNotFound();
    }

    if (!row.manual) {
      return this.failMissionNotFound();
    }

    if (row.status === "COMPLETED") {
      return this.failAlreadyCompleted();
    }

    const now = this.now();
    const nowIso = now.toISOString();

    const updated = await this.repository.updateMission({
      ...this.toSaveInput(row),
      currentValue: row.target,
      status: "COMPLETED",
      completedAt: nowIso,
      now: nowIso,
    });

    const progress = await this.recomputeProgress(
      userId,
      row.date,
      timeZone,
    );

    return {
      mission: this.toMission(updated),
      progress,
      streak: await this.readStreakSummary(userId),
    };
  }

  /**
   * Prepare the missions of a day.
   *
   * The missions of the day are generated from the plan, evaluated against
   * the data of the day and stored, so the day is reproducible and the
   * calendar can show it later.
   */
  private async prepareDay(
    userId: string,
    date: string,
    timeZone: string,
  ): Promise<{ missions: DailyMission[]; progress: DailyProgress }> {
    const input = await this.readGenerationInput(userId, date, timeZone);
    const observation = await this.readObservation(userId, date, timeZone);

    const generated = generateMissions(userId, input);
    const evaluated = evaluateMissions(generated, observation);

    const stored = await this.repository.listMissions(userId, date);

    // The missions that exist keep the state the user already reached: a
    // mission that was completed by hand never goes back to pending.
    const merged = evaluated.map((mission) => {
      const existing = stored.find((candidate) => candidate.id === mission.id);

      if (!existing || existing.status !== "COMPLETED") {
        return mission;
      }

      return {
        ...mission,
        status: existing.status,
        currentValue: existing.currentValue,
        completedAt: existing.completedAt,
      };
    });

    const nowIso = this.now().toISOString();

    await this.repository.saveMissions(
      merged.map((mission) => ({
        id: mission.id,
        userId,
        date: mission.date,
        kind: mission.kind,
        type: mission.type,
        target: mission.target,
        currentValue: mission.currentValue,
        unit: mission.unit,
        difficulty: mission.difficulty,
        xpReward: mission.xpReward,
        status: mission.status,
        source: mission.source,
        manual: mission.manual,
        completedAt: mission.completedAt,
        now: nowIso,
      })),
    );

    const progress = summarizeProgress(date, merged);

    await this.repository.saveProgress({
      userId,
      date,
      earnedXp: progress.earnedXp,
      requiredXp: progress.requiredXp,
      totalAvailableXp: progress.totalAvailableXp,
      goalCompleted: progress.goalCompleted,
      perfectDay: progress.perfectDay,
      protected: false,
      completedMissionCount: progress.completedMissionCount,
      totalMissionCount: progress.totalMissionCount,
      now: nowIso,
    });

    return {
      missions: merged,
      progress: { ...progress, ...dailyGoalGap(merged, progress.requiredXp) },
    };
  }

  /**
   * Settle the days that ended.
   *
   * A day is settled when it ended and it was never settled before. The
   * settlement uses the data the user recorded on that day, so a user who
   * trained and logged meals without opening the app still gets credit.
   */
  private async settleEndedDays(
    userId: string,
    timeZone: string,
    today: string,
  ): Promise<boolean> {
    const streak = await this.readStreakState(userId);
    const lastEvaluated = streak.lastEvaluatedDate;

    const from =
      lastEvaluated === null
        ? addDays(today, -(this.config.settlementLookbackDays - 1))
        : addDays(lastEvaluated, 1);

    if (from >= today) {
      return false;
    }

    const days = enumerateDays(from, addDays(today, -1)).filter(
      (day) => day >= from,
    );

    if (days.length === 0) {
      return false;
    }

    let state = streak;
    let changed = false;

    for (const day of days) {
      const progress = await this.settleDay(userId, day, timeZone, state);
      const result = settleDay(state, progress);

      state = result.state;
      changed = true;

      const nowIso = this.now().toISOString();

      await this.repository.saveProgress({
        userId,
        date: day,
        earnedXp: progress.earnedXp,
        requiredXp: progress.requiredXp,
        totalAvailableXp: progress.totalAvailableXp,
        goalCompleted: progress.goalCompleted,
        perfectDay: progress.perfectDay,
        protected: result.outcome.state === "PROTECTED",
        completedMissionCount: progress.completedMissionCount,
        totalMissionCount: progress.totalMissionCount,
        now: nowIso,
      });
    }

    const nowIso = this.now().toISOString();

    await this.repository.saveStreak({
      userId,
      currentStreak: state.currentStreak,
      longestStreak: state.longestStreak,
      lastSuccessfulDate: state.lastSuccessfulDate,
      streakFreezeCount: state.streakFreezeCount,
      totalSuccessfulDays: state.totalSuccessfulDays,
      totalPerfectDays: state.totalPerfectDays,
      lifetimeXp: state.lifetimeXp,
      lastEvaluatedDate: state.lastEvaluatedDate,
      now: nowIso,
    });

    return changed;
  }

  /**
   * The progress of a day that ended.
   *
   * The progress of the day is recomputed from the missions of the day and
   * the data the day recorded, so a day the user never opened the app is
   * still evaluated.
   */
  private async settleDay(
    userId: string,
    date: string,
    timeZone: string,
    _state: StreakState,
  ): Promise<DailyProgress> {
    const existing = await this.repository.findProgress(userId, date);

    if (existing) {
      return this.toProgress(existing);
    }

    const input = await this.readGenerationInput(userId, date, timeZone);
    const observation = await this.readObservation(userId, date, timeZone);

    const generated = generateMissions(userId, input);
    const evaluated = evaluateMissions(generated, observation);

    return summarizeProgress(date, evaluated);
  }

  /**
   * Recompute the progress of a day after a mission changed.
   */
  private async recomputeProgress(
    userId: string,
    date: string,
    timeZone: string,
  ): Promise<DailyProgress> {
    const rows = await this.repository.listMissions(userId, date);
    const missions = rows.map((row) => this.toMission(row));
    const progress = summarizeProgress(date, missions);

    const nowIso = this.now().toISOString();

    await this.repository.saveProgress({
      userId,
      date,
      earnedXp: progress.earnedXp,
      requiredXp: progress.requiredXp,
      totalAvailableXp: progress.totalAvailableXp,
      goalCompleted: progress.goalCompleted,
      perfectDay: progress.perfectDay,
      protected: false,
      completedMissionCount: progress.completedMissionCount,
      totalMissionCount: progress.totalMissionCount,
      now: nowIso,
    });

    return { ...progress, ...dailyGoalGap(missions, progress.requiredXp) };
  }

  /**
   * The inputs of the generation of the missions of a day.
   */
  private async readGenerationInput(
    userId: string,
    date: string,
    timeZone: string,
  ): Promise<MissionGenerationInput> {
    const profile = await this.onboardingRepository.findProfile(userId);
    const plan = await this.onboardingRepository.findInitialPlan(userId);

    if (!plan) {
      return {
        date,
        hasPlan: false,
        goal: null,
        trainingDaysPerWeek: 0,
        sessionMinutes: 0,
        dailySteps: null,
        proteinTargetGrams: null,
        calorieTarget: null,
        stepsTracked: false,
        restDay: false,
        experience: "BEGINNER",
      };
    }

    const trainingDays = plan.data.training.daysPerWeek;
    const trainingDayIndex = this.trainingDayIndex(date, trainingDays);

    return {
      date,
      hasPlan: true,
      goal: plan.data.goal as Goal,
      trainingDaysPerWeek: trainingDays,
      sessionMinutes: plan.data.training.sessionMinutes,
      dailySteps:
        plan.data.movement.dailySteps > 0
          ? plan.data.movement.dailySteps
          : null,
      proteinTargetGrams: plan.data.nutrition?.proteinGrams ?? null,
      calorieTarget: plan.data.nutrition?.dailyCalories ?? null,
      // AIVO has no source of steps yet, so the step mission is not
      // generated: it would ask for a number nobody can produce.
      stepsTracked: false,
      restDay: trainingDayIndex === null,
      experience: this.experienceOf(profile?.data.trainingExperience),
    };
  }

  /**
   * The day of the week the plan trains on.
   *
   * @returns The index of the training day, or `null` when the day is a
   * rest day.
   */
  private trainingDayIndex(
    date: string,
    trainingDaysPerWeek: number,
  ): number | null {
    if (trainingDaysPerWeek <= 0 || trainingDaysPerWeek >= 7) {
      return trainingDaysPerWeek >= 7 ? 0 : null;
    }

    // The week starts on a Monday, so the training days are the first
    // days of the week and the rest days are at its end.
    const parsed = new Date(`${date}T00:00:00Z`);
    const weekday = parsed.getUTCDay();
    const index = weekday === 0 ? 6 : weekday - 1;

    return index < trainingDaysPerWeek ? index : null;
  }

  /**
   * The experience of the user, which decides the budget of the day.
   */
  private experienceOf(
    experience: string | undefined,
  ): "BEGINNER" | "REGULAR" | "ADVANCED" {
    switch (experience) {
      case "EXPERIENCED":
        return "ADVANCED";
      case "REGULAR":
      case "OCCASIONAL":
        return "REGULAR";
      default:
        return "BEGINNER";
    }
  }

  /**
   * The data a day recorded.
   */
  private async readObservation(
    userId: string,
    date: string,
    timeZone: string,
  ): Promise<MissionObservationInput> {
    // The reads are bounded by the day: the observation of a day used to
    // read every meal, every session and every measurement the user ever
    // produced before it answered.
    const window = momentWindow(date, date);

    const [meals, sessions, measurements] = await Promise.all([
      this.nutritionRepository.listMealsBetween(
        userId,
        window.from,
        window.to,
      ),
      this.coachRepository.listSessions(userId, window.from, window.to),
      this.bodyRepository.listMeasurements(
        userId,
        window.from,
        window.to,
        null,
      ),
    ]);

    const mealsOfDay = meals.filter(
      (meal) => this.localDate(meal.consumedAt, timeZone) === date,
    );

    const sessionsOfDay = sessions.filter(
      (session) => this.localDate(session.startedAt, timeZone) === date,
    );

    const measuredOnDay = measurements.some(
      (measurement) =>
        this.localDate(measurement.measuredAt, timeZone) === date,
    );

    const completedKinds = await this.readManualCompletions(userId, date);

    return {
      loggedMeals: mealsOfDay.filter(
        (meal) => meal.type !== "SNACK",
      ).length,
      proteinGrams:
        mealsOfDay.length === 0
          ? null
          : mealsOfDay.reduce(
              (sum, meal) => sum + meal.nutrition.protein,
              0,
            ),
      calories:
        mealsOfDay.length === 0
          ? null
          : mealsOfDay.reduce(
              (sum, meal) => sum + meal.nutrition.calories,
              0,
            ),
      workoutMinutes:
        sessionsOfDay.length === 0
          ? null
          : Math.round(
              sessionsOfDay.reduce(
                (sum, session) => sum + session.durationSeconds,
                0,
              ) / 60,
            ),
      workoutSessions:
        sessionsOfDay.length === 0 ? null : sessionsOfDay.length,
      // AIVO has no source of steps yet.
      steps: null,
      weightRecorded: measuredOnDay,
      manualCompletions: completedKinds,
    };
  }

  /**
   * The missions the user completed by hand on a day.
   *
   * The manual completions live in the status of the stored missions, so the
   * settlement reads the missions of the day instead of a second table.
   */
  private async readManualCompletions(
    userId: string,
    date: string,
  ): Promise<MissionKind[]> {
    const rows = await this.repository.listMissions(userId, date);

    return rows
      .filter((row) => row.manual && row.status === "COMPLETED")
      .map((row) => row.kind);
  }

  /**
   * The local date of a moment.
   */
  private localDate(value: string, timeZone: string): string {
    const moment = new Date(value);

    if (Number.isNaN(moment.getTime())) {
      return "";
    }

    return toLocalDateKey(moment, timeZone);
  }

  /**
   * The state of the streak of the user.
   */
  private async readStreakState(userId: string): Promise<StreakState> {
    const row = await this.repository.findStreak(userId);

    if (!row) {
      return { ...EMPTY_STREAK };
    }

    return this.toStreakState(row);
  }

  /**
   * The summary of the streak of the user.
   */
  private async readStreakSummary(userId: string): Promise<StreakSummary> {
    const row = await this.repository.findStreak(userId);
    const state = row ? this.toStreakState(row) : { ...EMPTY_STREAK };

    return this.buildSummary(state);
  }

  /**
   * Build the summary of a streak state.
   */
  private buildSummary(state: StreakState): StreakSummary {
    const milestones = streakMilestones(state.longestStreak);

    const streak: UserStreak = {
      currentStreak: state.currentStreak,
      longestStreak: state.longestStreak,
      lastSuccessfulDate: state.lastSuccessfulDate,
      streakFreezeCount: state.streakFreezeCount,
      totalSuccessfulDays: state.totalSuccessfulDays,
      totalPerfectDays: state.totalPerfectDays,
      lifetimeXp: state.lifetimeXp,
    };

    const level: LevelInfo = levelForXp(state.lifetimeXp);

    return {
      streak,
      nextMilestone: milestones.nextMilestone,
      reachedMilestones: milestones.reachedMilestones,
      level,
    };
  }

  /**
   * Map a row of the streak table onto the state of the engine.
   */
  private toStreakState(row: UserStreakRow): StreakState {
    return {
      currentStreak: row.currentStreak,
      longestStreak: row.longestStreak,
      lastSuccessfulDate: row.lastSuccessfulDate,
      streakFreezeCount: row.streakFreezeCount,
      totalSuccessfulDays: row.totalSuccessfulDays,
      totalPerfectDays: row.totalPerfectDays,
      lifetimeXp: row.lifetimeXp,
      lastEvaluatedDate: row.lastEvaluatedDate,
    };
  }

  /**
   * Map a row of the mission table onto the mission of the contract.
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
   * Map a row of the progress table onto the progress of the contract.
   */
  private toProgress(row: DailyProgressRow): DailyProgress {
    return {
      date: row.date,
      earnedXp: row.earnedXp,
      requiredXp: row.requiredXp,
      totalAvailableXp: row.totalAvailableXp,
      goalCompleted: row.goalCompleted,
      perfectDay: row.perfectDay,
      protected: row.protected,
      completedMissionCount: row.completedMissionCount,
      totalMissionCount: row.totalMissionCount,
    };
  }

  /**
   * Map a progress onto a day of the calendar.
   */
  private toStreakDay(
    date: string,
    progress: DailyProgress | undefined,
    today: string,
  ): StreakDay {
    if (!progress || progress.totalMissionCount === 0) {
      return {
        date,
        state: date > today ? "FUTURE" : "PENDING",
        earnedXp: 0,
        requiredXp: 0,
        goalCompleted: false,
        perfectDay: false,
        missionCount: 0,
        completedMissionCount: 0,
      };
    }

    const state = progress.goalCompleted
      ? "COMPLETED"
      : progress.protected
        ? "PROTECTED"
        : date > today
          ? "FUTURE"
          : "MISSED";

    return {
      date,
      state,
      earnedXp: progress.earnedXp,
      requiredXp: progress.requiredXp,
      goalCompleted: progress.goalCompleted,
      perfectDay: progress.perfectDay,
      missionCount: progress.totalMissionCount,
      completedMissionCount: progress.completedMissionCount,
    };
  }

  /**
   * Map a row of the mission table onto the input of the repository.
   */
  private toSaveInput(row: DailyMissionRow) {
    return {
      id: row.id,
      userId: row.userId,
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
      now: this.now().toISOString(),
    };
  }

  /**
   * The last day of a month, as `YYYY-MM-DD`.
   */
  private lastDayOfMonth(month: string): string {
    const [year, monthNumber] = month.split("-").map(Number);
    const date = new Date(Date.UTC(year ?? 1970, (monthNumber ?? 1) - 1 + 1, 0));

    return date.toISOString().slice(0, 10);
  }

  /**
   * Fail with a missing mission.
   *
   * The service never returns `null` for a failure: the routes map the
   * failure onto the public error shape.
   */
  private failMissionNotFound(): never {
    throw new MissionsError(
      "MISSION_NOT_FOUND",
      "This mission does not exist.",
      404,
    );
  }

  /**
   * Fail with an already completed mission.
   */
  private failAlreadyCompleted(): never {
    throw new MissionsError(
      "MISSION_ALREADY_COMPLETED",
      "This mission is already completed.",
      409,
    );
  }
}
