import {
  buildWeeklyReport,
  enumerateDays,
  previousWeekRange,
  resolveWeekRange,
  toLocalDateKey,
  type WeeklyBodyMeasurement,
  type WeeklyMissionDay,
  type WeeklyNutritionDay,
  type WeeklyReportEngineInput,
  type WeeklySessionInput,
} from "@aivo/analytics";
import type {
  Goal,
  OnboardingProfile,
  WeeklyReport,
  WeeklyReportContent,
  WeeklyReportPreferences,
} from "@aivo/types";
import {
  weeklyReportPreferencesSchema,
  weeklyReportQuerySchema,
  type WeeklyReportPreferencesInput,
  type WeeklyReportQueryInput,
} from "@aivo/validation";

import type {
  BodyRepository,
  BodyWeightMeasurementRow,
  CoachRepository,
  MealRow,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
  WeeklyReportPreferenceRow,
  WeeklyReportRepository,
  WeeklyReportRow,
  WorkoutSessionRow,
} from "../../db/types";

import type { FeatureGuard } from "../billing/billing.guard";
import { SubscriptionError } from "../billing/billing.errors";
import type { WeeklyReportAiProvider } from "./weekly-report.ai.provider";
import type { WeeklyReportConfig } from "./weekly-report.config";
import { WeeklyReportError } from "./weekly-report.errors";

/**
 * The dependencies of the weekly report service.
 *
 * The weekly report feature never owns primary data: it reads the meals of
 * the nutrition feature, the sessions of the coach feature, the missions and
 * the streak of the missions feature, the measurements of the body feature
 * and the profile and the plan of the onboarding feature.
 */
export type WeeklyReportServiceDependencies = {
  repository: WeeklyReportRepository;
  missionRepository: MissionRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  bodyRepository: BodyRepository;
  /** The model that rewrites the wording, when it is available. */
  aiProvider: WeeklyReportAiProvider | null;
  config: WeeklyReportConfig;
  /** The moment the service considers to be now. */
  now: () => Date;
  /**
   * The guard of the paid features.
   *
   * The AI wording of a report costs an inference, so it is metered. The
   * guard is optional so that the service stays usable without billing.
   */
  guard?: FeatureGuard | null;
};

/** The request of the endpoints of the weekly report. */
export type WeeklyReportRequest = {
  timeZone: string;
  limit: number;
};

/** The request of the endpoint of the preferences. */
export type WeeklyReportPreferencesRequest = WeeklyReportPreferencesInput;

/**
 * The error of an invalid request of the weekly report feature.
 *
 * The routes catch it and answer with a 400 before any data is read.
 */
export class WeeklyReportRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WeeklyReportRequestError";
  }
}

/**
 * The service of the weekly report.
 *
 * The service assembles the week from the data the owning domains recorded,
 * hands it to the deterministic engine of `@aivo/analytics` and stores the
 * result. The generation is idempotent: one report exists per user and per
 * period, so a retry never creates a second report.
 *
 * The model never produces a number of the report. It may rewrite the
 * wording of the content, and the deterministic wording stays in place when
 * the model is unavailable or answers something invalid.
 */
export class WeeklyReportService {
  private readonly repository: WeeklyReportRepository;
  private readonly missionRepository: MissionRepository;
  private readonly onboardingRepository: OnboardingRepository;
  private readonly nutritionRepository: NutritionRepository;
  private readonly coachRepository: CoachRepository;
  private readonly bodyRepository: BodyRepository;
  private readonly aiProvider: WeeklyReportAiProvider | null;
  private readonly config: WeeklyReportConfig;
  private readonly now: () => Date;
  private readonly guard: FeatureGuard | null;

  constructor(dependencies: WeeklyReportServiceDependencies) {
    this.repository = dependencies.repository;
    this.missionRepository = dependencies.missionRepository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.bodyRepository = dependencies.bodyRepository;
    this.aiProvider = dependencies.aiProvider;
    this.config = dependencies.config;
    this.now = dependencies.now;
    this.guard = dependencies.guard ?? null;
  }

  /**
   * Read the request of the endpoints of the weekly report.
   */
  parseRequest(query: Record<string, string | undefined>): WeeklyReportRequest {
    const parsed = weeklyReportQuerySchema.safeParse(query);

    if (!parsed.success) {
      throw new WeeklyReportRequestError(
        parsed.error.issues[0]?.message ?? "The query is invalid.",
      );
    }

    const input: WeeklyReportQueryInput = parsed.data;

    return {
      timeZone: input.tz ?? this.config.defaultTimeZone,
      limit: input.limit ?? this.config.historyLimit,
    };
  }

  /**
   * Read the body of the endpoint of the preferences.
   */
  parsePreferencesRequest(
    body: unknown,
  ): WeeklyReportPreferencesRequest {
    const parsed = weeklyReportPreferencesSchema.safeParse(body);

    if (!parsed.success) {
      throw new WeeklyReportRequestError(
        parsed.error.issues[0]?.message ?? "The body is invalid.",
      );
    }

    return parsed.data;
  }

  /**
   * The history of the reports of the user.
   *
   * The history generates the report of the last completed week when it does
   * not exist yet, so the screen always shows the week that just ended. The
   * generation is idempotent: opening the screen twice never creates two
   * reports.
   */
  async listReports(
    userId: string,
    request: WeeklyReportRequest,
  ): Promise<{
    reports: {
      id: string;
      periodStart: string;
      periodEnd: string;
      headline: string;
      completionRate: number | null;
      score: number | null;
      generatedAt: string | null;
    }[];
  }> {
    try {
      await this.generateForLastCompletedWeek(userId, request);
    } catch {
      // The history is a read: a failing generation never hides the reports
      // that already exist. The user can open the report itself, which
      // reports the failure.
    }

    const rows = await this.repository.listReports(userId, request.limit);

    return {
      reports: rows.map((row) => ({
        id: row.id,
        periodStart: row.periodStart,
        periodEnd: row.periodEnd,
        headline: row.content.headline ?? "",
        completionRate: row.missions.completionRate ?? null,
        score: row.score.score ?? null,
        generatedAt: row.generatedAt,
      })),
    };
  }

  /**
   * The most recent report of the user.
   *
   * The endpoint generates the report of the last completed week when it does
   * not exist yet, so the screen always shows the week that just ended.
   */
  async getLatest(
    userId: string,
    request: WeeklyReportRequest,
  ): Promise<{ report: WeeklyReport | null }> {
    const existing = await this.repository.findLatestReport(userId);

    if (existing) {
      return { report: this.toReport(existing) };
    }

    const report = await this.generateForLastCompletedWeek(userId, request);

    return { report };
  }

  /**
   * One report of the user.
   *
   * The report of another user is not found: the authorization never relies
   * on the client.
   */
  async getReport(
    userId: string,
    reportId: string,
  ): Promise<{ report: WeeklyReport }> {
    const row = await this.repository.findReport(userId, reportId);

    if (!row) {
      throw new WeeklyReportError(
        "REPORT_NOT_FOUND",
        "This weekly report does not exist.",
        404,
      );
    }

    return { report: this.toReport(row) };
  }

  /**
   * The preferences of the weekly report of the user.
   *
   * A user who never touched the preferences gets the defaults, so the
   * settings screen always shows something.
   */
  async getPreferences(userId: string): Promise<{
    preferences: WeeklyReportPreferences;
  }> {
    const row = await this.repository.findPreferences(userId);

    return { preferences: this.toPreferences(row) };
  }

  /**
   * Store the preferences of the weekly report of the user.
   */
  async savePreferences(
    userId: string,
    request: WeeklyReportPreferencesRequest,
  ): Promise<{ preferences: WeeklyReportPreferences }> {
    const now = this.now().toISOString();

    const row = await this.repository.savePreferences({
      userId,
      enabled: request.enabled,
      deliveryDay: request.deliveryDay,
      deliveryHour: request.deliveryHour,
      timezone: request.timezone,
      detailLevel: request.detailLevel,
      emailEnabled: request.emailEnabled,
      now,
    });

    return { preferences: this.toPreferences(row) };
  }

  /**
   * Generate the report of the last completed week.
   *
   * The week is the week before the week the user lives in: a report covers
   * seven days that are over, never a day that is still running.
   */
  private async generateForLastCompletedWeek(
    userId: string,
    request: WeeklyReportRequest,
  ): Promise<WeeklyReport | null> {
    const now = this.now();
    const today = toLocalDateKey(now, request.timeZone);
    const current = resolveWeekRange(today);
    const period = previousWeekRange(current);

    const existing = await this.repository.findReportByPeriod(
      userId,
      period.from,
      period.to,
    );

    if (existing) {
      return this.toReport(existing);
    }

    const report = await this.generate(userId, period, request.timeZone);

    return report;
  }

  /**
   * Generate the report of a period and store it.
   *
   * The generation is idempotent: the unique constraint of the period makes
   * a concurrent generation overwrite the same report instead of creating a
   * second one.
   */
  private async generate(
    userId: string,
    period: { from: string; to: string },
    timeZone: string,
  ): Promise<WeeklyReport> {
    const now = this.now();
    const nowIso = now.toISOString();
    const previous = previousWeekRange(period);

    const baseline = await this.repository.findReportByPeriod(
      userId,
      previous.from,
      previous.to,
    );

    const input = await this.buildEngineInput(
      userId,
      period,
      previous,
      timeZone,
      baseline !== null,
    );

    const report = buildWeeklyReport(input);

    const content = await this.rewriteContent(userId, report, period, timeZone);

    const stored = await this.repository.saveReport({
      id: this.buildReportId(userId, period),
      userId,
      periodStart: period.from,
      periodEnd: period.to,
      timezone: timeZone,
      status: "GENERATED",
      emailStatus: "NOT_SCHEDULED",
      isFirstReport: baseline === null,
      overview: report.overview,
      goal: report.goal,
      workout: report.workout,
      nutrition: report.nutrition,
      activity: report.activity,
      recovery: report.recovery,
      missions: report.missions,
      body: report.body,
      trends: report.trends,
      content,
      score: report.score,
      generatedAt: nowIso,
      aiGeneratedAt: content.aiGeneratedAt ?? null,
      emailedAt: null,
      now: nowIso,
    });

    return this.toReport(stored);
  }

  /**
   * The identifier of a report.
   *
   * The identifier is derived from the user and the period, so the same
   * period always produces the same identifier.
   */
  private buildReportId(
    userId: string,
    period: { from: string; to: string },
  ): string {
    return `wr_${userId}_${period.from}`;
  }

  /**
   * Rewrite the wording of the content with the model.
   *
   * The deterministic wording stays in place when the model is unavailable or
   * answers something invalid: a report is never lost because of the model.
   */
  private async rewriteContent(
    userId: string,
    report: ReturnType<typeof buildWeeklyReport>,
    period: { from: string; to: string },
    timeZone: string,
  ): Promise<WeeklyReportContent & { aiGeneratedAt: string | null }> {
    const deterministic = report.content;

    if (!this.aiProvider) {
      return { ...deterministic, aiGeneratedAt: null };
    }

    // The Free plan gets the deterministic report. The AI wording is a paid
    // feature, so a user without it keeps the report of the engine.
    if (this.guard && !(await this.guard.isEnabled(userId, "AI_WEEKLY_REPORT"))) {
      return { ...deterministic, aiGeneratedAt: null };
    }

    // The wording costs an inference, so the quota is reserved before it runs
    // and released when it fails.
    //
    // An exhausted quota keeps the report of the engine: the plan carries the
    // feature, so `isEnabled` passes, but the reservation is still refused
    // once the window is used up, and the refusal used to fail the report.
    let reservation: Awaited<ReturnType<FeatureGuard["reserve"]>> | null = null;

    if (this.guard) {
      try {
        reservation = await this.guard.reserve(userId, "AI_WEEKLY_REPORT");
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return { ...deterministic, aiGeneratedAt: null };
        }

        throw error;
      }
    }

    try {
      const rewritten = await this.aiProvider.rewrite({
        periodStart: period.from,
        periodEnd: period.to,
        completedSessions: report.workout.completedSessions,
        plannedSessions: report.workout.plannedSessions,
        previousCompletedSessions: report.workout.completedSessions,
        averageCalories: report.nutrition.averageCalories,
        targetCalories: report.nutrition.targetCalories,
        averageProteinGrams: report.nutrition.averageProteinGrams,
        targetProteinGrams: report.nutrition.targetProteinGrams,
        loggedDays: report.nutrition.loggedDays,
        completedMissions: report.missions.completedMissions,
        totalMissions: report.missions.totalMissions,
        currentStreak: report.missions.currentStreak,
        goalProgressPercent: report.goal.progressPercent,
        score: report.score.score,
        insightKinds: deterministic.insights.map((insight) => insight.kind),
        improvementKind: deterministic.improvementArea?.kind ?? null,
        locale: this.localeOf(userId),
      });

      if (!rewritten) {
        await reservation?.release();
        return { ...deterministic, aiGeneratedAt: null };
      }

      const insights = deterministic.insights.map((insight) => {
        const rewrittenInsight = rewritten.insights.find(
          (candidate) => candidate.kind === insight.kind,
        );

        if (!rewrittenInsight) {
          return insight;
        }

        return {
          ...insight,
          title: rewrittenInsight.title,
          message: rewrittenInsight.message,
        };
      });

      const improvementArea =
        deterministic.improvementArea === null
          ? null
          : {
              ...deterministic.improvementArea,
              title:
                rewritten.improvement?.title ?? deterministic.improvementArea.title,
              message:
                rewritten.improvement?.message ??
                deterministic.improvementArea.message,
              suggestion:
                rewritten.improvement?.suggestion ??
                deterministic.improvementArea.suggestion,
            };

      await reservation?.commit();

      return {
        headline: rewritten.headline,
        summary: rewritten.summary,
        insights,
        highlight: deterministic.highlight,
        improvementArea,
        nextWeekFocus: deterministic.nextWeekFocus,
        aiGeneratedAt: this.now().toISOString(),
      };
    } catch {
      // The model failed: the deterministic wording is the report.
      await reservation?.release();
      return { ...deterministic, aiGeneratedAt: null };
    }
  }
  /**
   * The language of the report of a user.
   *
   * AIVO is a Vietnam-first product, so the report is written in Vietnamese
   * unless the user chose another language in the profile.
   */
  private localeOf(_userId: string): "vi" | "en" {
    return "vi";
  }

  /**
   * The input of the engine, built from the data of the owning domains.
   */
  private async buildEngineInput(
    userId: string,
    period: { from: string; to: string },
    previous: { from: string; to: string },
    timeZone: string,
    hasBaseline: boolean,
  ): Promise<WeeklyReportEngineInput> {
    const profile = await this.onboardingRepository.findProfile(userId);
    const plan = await this.onboardingRepository.findInitialPlan(userId);

    const sessions = await this.readSessions(
      userId,
      previous.from,
      period.to,
      timeZone,
    );

    const nutritionDays = await this.readNutritionDays(
      userId,
      previous.from,
      period.to,
      timeZone,
    );

    const missionRows = await this.missionRepository.listProgressBetween(
      userId,
      previous.from,
      period.to,
    );

    const missionDays: WeeklyMissionDay[] = missionRows.map((row) => ({
      date: row.date,
      completedMissions: row.completedMissionCount,
      totalMissions: row.totalMissionCount,
      perfectDay: row.perfectDay,
      earnedXp: row.earnedXp,
    }));

    const streak = await this.missionRepository.findStreak(userId);

    const measurements = await this.bodyRepository.listMeasurements(
      userId,
      null,
      null,
      null,
    );

    const bodyMeasurements: WeeklyBodyMeasurement[] = [];

    for (const measurement of measurements) {
      const date = this.localDate(measurement.measuredAt, timeZone);

      if (!date) {
        continue;
      }

      bodyMeasurements.push({
        date,
        weightKg: measurement.weightKg,
        bodyFatPercent: measurement.bodyFatPercent ?? null,
        waistCm: measurement.waistCm ?? null,
      });
    }

    const weekMeasurements = bodyMeasurements.filter(
      (measurement) =>
        measurement.date >= period.from && measurement.date <= period.to,
    );

    const previousMeasurements = bodyMeasurements.filter(
      (measurement) =>
        measurement.date >= previous.from && measurement.date <= previous.to,
    );

    const currentWeightKg = this.latestWeight(bodyMeasurements);

    const goalStartWeightKg =
      profile?.data.weightKg ?? this.oldestWeight(bodyMeasurements);

    return {
      periodStart: period.from,
      periodEnd: period.to,
      hasBaseline,
      sessions: sessions.filter(
        (session) => session.date >= period.from && session.date <= period.to,
      ),
      previousSessions: sessions.filter(
        (session) =>
          session.date >= previous.from && session.date <= previous.to,
      ),
      plannedSessions: this.plannedSessions(plan?.data.training.daysPerWeek ?? null),
      nutritionDays: nutritionDays.filter(
        (day) => day.date >= period.from && day.date <= period.to,
      ),
      previousNutritionDays: nutritionDays.filter(
        (day) => day.date >= previous.from && day.date <= previous.to,
      ),
      targetCalories: plan?.data.nutrition?.dailyCalories ?? null,
      targetProteinGrams: plan?.data.nutrition?.proteinGrams ?? null,
      missionDays: missionDays.filter(
        (day) => day.date >= period.from && day.date <= period.to,
      ),
      previousMissionDays: missionDays.filter(
        (day) => day.date >= previous.from && day.date <= previous.to,
      ),
      currentStreak: streak?.currentStreak ?? 0,
      longestStreak: streak?.longestStreak ?? 0,
      goalType: this.goalType(profile?.data.primaryGoal),
      goalStartWeightKg,
      goalTargetWeightKg: profile?.data.targetWeightKg ?? null,
      currentWeightKg,
      weekAverageWeightKg: this.averageWeight(weekMeasurements),
      previousWeekAverageWeightKg: this.averageWeight(previousMeasurements),
      weekStartWeightKg: this.averageWeight(
        bodyMeasurements.filter((measurement) => measurement.date === period.from),
      ),
      bodyMeasurements: weekMeasurements,
      activityTracked: false,
      steps: null,
      dailyStepTarget: plan?.data.movement.dailySteps ?? null,
      activeMinutes: null,
      activeCalories: null,
      recoveryState: "insufficient_data",
      averageSleepMinutes: null,
      // AIVO has no source of sleep yet, so the target comes from the
      // questionnaire and the measurement stays missing.
      sleepTargetMinutes: this.sleepTargetMinutes(
        profile?.data.sleepRange ?? null,
      ),
      recoveryMissingInputs: ["sleep", "soreness", "energy"],
    };
  }

  /**
   * The sessions of a user, as the engine reads them.
   */
  private async readSessions(
    userId: string,
    from: string,
    to: string,
    timeZone: string,
  ): Promise<WeeklySessionInput[]> {
    const rows = await this.coachRepository.listSessions(userId, from, to);
    const sessions: WeeklySessionInput[] = [];

    for (const row of rows) {
      const date = this.localDate(row.completedAt, timeZone);

      if (!date) {
        continue;
      }

      const exercises = await this.coachRepository.listSessionExercises(row.id);
      const load = this.sessionLoad(row, exercises);
      const muscleLoad = this.muscleLoad(exercises, load);

      sessions.push({ date, durationSeconds: row.durationSeconds, load, muscleLoad });
    }

    return sessions.sort((left, right) => left.date.localeCompare(right.date));
  }

  /**
   * The load of a session.
   */
  private sessionLoad(
    row: WorkoutSessionRow,
    exercises: { validReps: number }[],
  ): number {
    const minutes = row.durationSeconds / 60;

    if (row.perceivedExertion !== null) {
      return minutes * row.perceivedExertion;
    }

    return exercises.reduce((total, exercise) => total + exercise.validReps, 0);
  }

  /**
   * The load of every muscle group of a session.
   */
  private muscleLoad(
    exercises: { exerciseId: string; validReps: number }[],
    totalLoad: number,
  ): { muscleGroup: string; load: number }[] {
    if (exercises.length === 0) {
      return [];
    }

    const totals = new Map<string, number>();
    let totalReps = 0;

    for (const exercise of exercises) {
      totals.set(
        exercise.exerciseId,
        (totals.get(exercise.exerciseId) ?? 0) + exercise.validReps,
      );
      totalReps += exercise.validReps;
    }

    return [...totals.entries()]
      .map(([muscleGroup, reps]) => ({
        muscleGroup,
        load:
          totalReps > 0 ? (totalLoad * reps) / totalReps : totalLoad / totals.size,
      }))
      .sort((left, right) => right.load - left.load);
  }

  /**
   * The nutrition of every day that carries meals.
   */
  private async readNutritionDays(
    userId: string,
    from: string,
    to: string,
    timeZone: string,
  ): Promise<WeeklyNutritionDay[]> {
    const meals = await this.nutritionRepository.listMealsByUser(userId);
    const byDay = new Map<string, { calories: number; proteinGrams: number }>();

    for (const meal of meals) {
      const date = this.localDate(meal.consumedAt, timeZone);

      if (!date || date < from || date > to) {
        continue;
      }

      const existing = byDay.get(date) ?? { calories: 0, proteinGrams: 0 };

      byDay.set(date, {
        calories: existing.calories + meal.nutrition.calories,
        proteinGrams: existing.proteinGrams + meal.nutrition.protein,
      });
    }

    return [...byDay.entries()]
      .map(([date, totals]) => ({
        date,
        calories: totals.calories,
        proteinGrams: totals.proteinGrams,
      }))
      .sort((left, right) => left.date.localeCompare(right.date));
  }

  /**
   * The local date of a moment.
   */
  private localDate(value: string, timeZone: string): string | null {
    const moment = new Date(value);

    if (Number.isNaN(moment.getTime())) {
      return null;
    }

    return toLocalDateKey(moment, timeZone);
  }

  /**
   * The number of sessions the plan schedules in a week.
   */
  private plannedSessions(daysPerWeek: number | null): number | null {
    if (daysPerWeek === null || daysPerWeek <= 0) {
      return null;
    }

    return Math.min(7, Math.round(daysPerWeek));
  }

  /**
   * The daily sleep target of the user, in minutes.
   *
   * The target comes from the questionnaire of the onboarding: AIVO has no
   * source of sleep yet, so the measurement of the week stays missing.
   */
  private sleepTargetMinutes(
    sleepRange: OnboardingProfile["sleepRange"] | null | undefined,
  ): number | null {
    switch (sleepRange) {
      case "UNDER_5":
        return 5 * 60;
      case "FIVE_TO_SIX":
        return 7 * 60;
      case "SIX_TO_SEVEN":
        return 8 * 60;
      case "SEVEN_TO_EIGHT":
        return 8 * 60;
      case "OVER_8":
        return 8 * 60;
      default:
        return null;
    }
  }

  /**
   * The kind of the goal of the user.
   */
  private goalType(goal: Goal | undefined): WeeklyReport["goal"]["type"] {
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
   * The last known weight of the user.
   */
  private latestWeight(
    measurements: WeeklyBodyMeasurement[],
  ): number | null {
    const sorted = [...measurements].sort((left, right) =>
      left.date.localeCompare(right.date),
    );

    return sorted.length > 0 ? (sorted[sorted.length - 1]?.weightKg ?? null) : null;
  }

  /**
   * The oldest known weight of the user.
   */
  private oldestWeight(
    measurements: WeeklyBodyMeasurement[],
  ): number | null {
    const sorted = [...measurements].sort((left, right) =>
      left.date.localeCompare(right.date),
    );

    return sorted.length > 0 ? (sorted[0]?.weightKg ?? null) : null;
  }

  /**
   * The average weight of a set of measurements.
   */
  private averageWeight(
    measurements: WeeklyBodyMeasurement[],
  ): number | null {
    if (measurements.length === 0) {
      return null;
    }

    const total = measurements.reduce(
      (sum, measurement) => sum + measurement.weightKg,
      0,
    );

    return total / measurements.length;
  }

  /**
   * Map a row of the report table onto the report of the contract.
   */
  private toReport(row: WeeklyReportRow): WeeklyReport {
    return {
      id: row.id,
      userId: row.userId,
      periodStart: row.periodStart,
      periodEnd: row.periodEnd,
      timezone: row.timezone,
      status: row.status,
      emailStatus: row.emailStatus,
      overview: row.overview,
      goal: row.goal,
      workout: row.workout,
      nutrition: row.nutrition,
      activity: row.activity,
      recovery: row.recovery,
      missions: row.missions,
      body: row.body,
      trends: row.trends,
      content: row.content,
      score: row.score,
      isFirstReport: row.isFirstReport,
      generatedAt: row.generatedAt,
      aiGeneratedAt: row.aiGeneratedAt,
      emailedAt: row.emailedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Map a row of the preferences table onto the preferences of the contract.
   */
  private toPreferences(
    row: WeeklyReportPreferenceRow | null,
  ): WeeklyReportPreferences {
    if (!row) {
      return {
        enabled: true,
        deliveryDay: 1,
        deliveryHour: 7,
        timezone: this.config.defaultTimeZone,
        detailLevel: "SUMMARY",
        emailEnabled: true,
      };
    }

    return {
      enabled: row.enabled,
      deliveryDay: row.deliveryDay,
      deliveryHour: row.deliveryHour,
      timezone: row.timezone,
      detailLevel: row.detailLevel,
      emailEnabled: row.emailEnabled,
    };
  }
}
