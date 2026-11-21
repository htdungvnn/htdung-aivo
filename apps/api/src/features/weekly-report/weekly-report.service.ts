import {
  addDays,
  buildWeeklyReport,
  enumerateDays,
  previousWeekRange,
  resolveWeekRange,
  startOfWeek,
  toLocalDateKey,
  type LoadDayInput,
  type WeeklyBodyMeasurement,
  type WeeklyMissionDay,
  type WeeklyNutritionDay,
  type WeeklyReportEngineInput,
  type WeeklySessionInput,
  type WeeklySlotOutcome,
} from "@aivo/analytics";
import type {
  AnalysisMealPhoto,
  CopyDescriptor,
  ExerciseId,
  Goal,
  HealthSnapshotNutritionTarget,
  OnboardingProfile,
  ProgramSlot,
  WeeklyReport,
  WeeklyReportContent,
  WeeklyReportDepth,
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
  HealthRepository,
  HealthSnapshotRow,
  MealRow,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
  WeeklyReportPreferenceRow,
  WeeklyReportRepository,
  WeeklyReportRow,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../../db/types";

import type { WeeklyReportConfig } from "./weekly-report.config";
import { WeeklyReportError } from "./weekly-report.errors";
import type { FeatureGuard } from "../billing/billing.guard";
import type { ProgramService } from "../program/program.service";

/**
 * The moments that cover a range of local days, in any timezone.
 *
 * The rows are stored with UTC moments and the report works in local days. A
 * local day never starts more than 14 hours away from UTC, so one day of
 * margin on each side covers every timezone; the rows are then filtered by
 * their local day, which keeps the result exact.
 */
export function momentWindow(
  fromDate: string,
  toDate: string,
): { from: string; to: string } {
  const day = 24 * 60 * 60 * 1000;
  const from = new Date(Date.parse(`${fromDate}T00:00:00.000Z`) - day);
  const to = new Date(Date.parse(`${toDate}T23:59:59.999Z`) + day);

  return { from: from.toISOString(), to: to.toISOString() };
}

/**
 * The headline of a report that was stored before the copy became a
 * descriptor.
 *
 * A report generated before the change stores a sentence and not a key. The
 * sentence is kept as it is, so a report that was already written still
 * shows its own headline, and the interface falls back to the key of the
 * headline when the sentence is missing.
 */
function storedHeadline(headline: unknown): CopyDescriptor {
  if (typeof headline === "string") {
    return { key: "engineCopy.headline.legacy", vars: { text: headline } };
  }

  if (
    headline &&
    typeof headline === "object" &&
    typeof (headline as CopyDescriptor).key === "string"
  ) {
    return headline as CopyDescriptor;
  }

  return { key: "engineCopy.headline.default" };
}

/**
 * A sentence of a report that was stored before the copy became a
 * descriptor.
 *
 * The sentence is kept as it is. The client renders it in the language of the
 * reader when the sentence already is a sentence, and it falls back to the
 * generic sentence of the section when the stored value is not usable.
 */
function storedSentence(
  value: unknown,
  fallbackKey: string,
): CopyDescriptor {
  if (
    value &&
    typeof value === "object" &&
    typeof (value as CopyDescriptor).key === "string"
  ) {
    return value as CopyDescriptor;
  }

  if (typeof value === "string" && value.length > 0) {
    return { key: "engineCopy.headline.legacy", vars: { text: value } };
  }

  return { key: fallbackKey };
}

/**
 * The content of a report that was stored before the copy became a
 * descriptor.
 *
 * A report generated before the change stored sentences, and the contract
 * now stores descriptors. The report is read back as it was written: the
 * sentence of the stored report is kept as it is, so no report that was
 * already written loses its own wording.
 *
 * The content of a report is written by the engine on every generation, so
 * this only concerns the reports that were stored before the change.
 */
function storedContent(content: unknown): WeeklyReportContent {
  const raw = (content ?? {}) as Record<string, unknown>;

  const summary = Array.isArray(raw.summary)
    ? raw.summary.map((part) =>
        storedSentence(part, "engineCopy.summary.empty"),
      )
    : typeof raw.summary === "string" && raw.summary.length > 0
      ? [
          {
            key: "engineCopy.headline.legacy",
            vars: { text: raw.summary },
          } satisfies CopyDescriptor,
        ]
      : [{ key: "engineCopy.summary.empty" } satisfies CopyDescriptor];

  const insights = Array.isArray(raw.insights)
    ? (raw.insights as Record<string, unknown>[]).map((insight) => ({
        ...insight,
        title: storedSentence(insight?.title, "engineCopy.insight.goal.title"),
        message: storedSentence(
          insight?.message,
          "engineCopy.insight.goal.message",
        ),
      }))
    : [];

  const highlight = raw.highlight
    ? {
        ...(raw.highlight as Record<string, unknown>),
        message: storedSentence(
          (raw.highlight as Record<string, unknown>).message,
          "engineCopy.highlight.workouts",
        ),
      }
    : null;

  const improvementArea = raw.improvementArea
    ? {
        ...(raw.improvementArea as Record<string, unknown>),
        title: storedSentence(
          (raw.improvementArea as Record<string, unknown>).title,
          "engineCopy.improvement.training.title",
        ),
        message: storedSentence(
          (raw.improvementArea as Record<string, unknown>).message,
          "engineCopy.improvement.training.message",
        ),
        suggestion: storedSentence(
          (raw.improvementArea as Record<string, unknown>).suggestion,
          "engineCopy.improvement.training.suggestion",
        ),
      }
    : null;

  return {
    headline: storedHeadline(raw.headline),
    summary,
    insights: insights as WeeklyReportContent["insights"],
    highlight: highlight as WeeklyReportContent["highlight"],
    improvementArea:
      improvementArea as WeeklyReportContent["improvementArea"],
    nextWeekFocus: Array.isArray(raw.nextWeekFocus)
      ? (raw.nextWeekFocus as WeeklyReportContent["nextWeekFocus"])
      : [],
  };
}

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
  /**
   * The repository of the materialized health state.
   *
   * The report reads the snapshots of the period: the recovery of the week
   * and the target that was in force come from the conclusions of the
   * engine, not from a second computation of the same question.
   *
   * It is optional so that the service stays usable without the health
   * feature.
   */
  healthRepository?: HealthRepository | null;
  /**
   * The program of the user.
   *
   * The progression of the report compares what the program prescribed with
   * what the user did, so the report needs the program of the user.
   *
   * It is optional so that the service stays usable without the program
   * feature: without it the report has no progression.
   */
  program?: ProgramService | null;
  config: WeeklyReportConfig;
  /**
   * The guard of the paid features.
   *
   * The guard resolves the depth of the report from the entitlements of the
   * user. It is optional so that the service stays usable without billing:
   * a service without a guard reads the full report.
   */
  guard?: FeatureGuard | null;
  /** The moment the service considers to be now. */
  now: () => Date;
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
  private readonly healthRepository: HealthRepository | null;
  private readonly program: ProgramService | null;
  private readonly config: WeeklyReportConfig;
  private readonly guard: FeatureGuard | null;
  private readonly now: () => Date;

  constructor(dependencies: WeeklyReportServiceDependencies) {
    this.repository = dependencies.repository;
    this.missionRepository = dependencies.missionRepository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.bodyRepository = dependencies.bodyRepository;
    this.healthRepository = dependencies.healthRepository ?? null;
    this.program = dependencies.program ?? null;
    this.config = dependencies.config;
    this.guard = dependencies.guard ?? null;
    this.now = dependencies.now;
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
      headline: CopyDescriptor;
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
        headline: storedContent(row.content).headline,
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
      if (this.isLegacyContent(existing.content)) {
        // The report was written before the copy became a descriptor. It is
        // generated again, so the report carries the same wording in the
        // language of the reader as every other report.
        return {
          report: await this.generate(
            userId,
            { from: existing.periodStart, to: existing.periodEnd },
            request.timeZone,
          ),
        };
      }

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
      if (this.isLegacyContent(existing.content)) {
        // The report was written before the copy became a descriptor. It is
        // generated again, so the report of the week carries the same
        // wording in the language of the reader as every other report.
        return this.generate(userId, period, request.timeZone);
      }

      return this.toReport(existing);
    }

    const report = await this.generate(userId, period, request.timeZone);

    return report;
  }

  /**
   * True when the content of a report was written before the copy became a
   * descriptor.
   *
   * A report that carries a sentence instead of a key is a report of the
   * previous format. The report is generated again, so the sentences of the
   * engine are described and not written, and the client renders them in the
   * language of the reader.
   */
  private isLegacyContent(content: unknown): boolean {
    const raw = (content ?? {}) as Record<string, unknown>;

    if (typeof raw.headline === "string") {
      return true;
    }

    if (typeof raw.summary === "string") {
      return true;
    }

    const parts = Array.isArray(raw.summary) ? raw.summary : [];
    const insightList = Array.isArray(raw.insights) ? raw.insights : [];

    return (
      parts.some((part) => typeof part === "string") ||
      insightList.some(
        (insight) =>
          typeof (insight as Record<string, unknown>)?.title === "string" ||
          typeof (insight as Record<string, unknown>)?.message === "string",
      )
    );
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

    const depth = await this.resolveDepth(userId);

    const input = await this.buildEngineInput(
      userId,
      period,
      previous,
      timeZone,
      baseline !== null,
      depth,
    );

    const report = buildWeeklyReport(input);

    // The report is the content of the engine. No model rewrites it
    // (2026-11-18): the web report page shows the same format for every
    // period, built from the numbers alone.
    const content = report.content;

    const stored = await this.repository.saveReport({
      id: this.buildReportId(userId, period),
      userId,
      periodStart: period.from,
      periodEnd: period.to,
      timezone: timeZone,
      depth,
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
      aiGeneratedAt: null,
      emailedAt: null,
      now: nowIso,
    });

    return this.toReport(stored);
  }

  /**
   * The depth of the report of a user.
   *
   * The Free plan keeps a weekly report, so the request is never refused.
   * The depth decides how much the report holds: the Free user reads the
   * basic report, and the paid user reads the full one.
   *
   * The depth is resolved from the entitlements of the user on the server.
   * A client never decides it.
   */
  private async resolveDepth(userId: string): Promise<WeeklyReportDepth> {
    if (!this.guard) {
      return "FULL";
    }

    const full = await this.guard.isEnabled(userId, "AI_WEEKLY_REPORT");

    return full ? "FULL" : "BASIC";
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
    depth: WeeklyReportDepth,
  ): Promise<WeeklyReportEngineInput> {
    // Every read is bounded to the two weeks of the report, or to one row,
    // and the reads are independent, so they run together. The meals and the
    // measurements used to be the whole history of the user.
    const window = momentWindow(previous.from, period.to);
    const [
      profile,
      plan,
      sessions,
      nutritionDays,
      missionRows,
      streak,
      windowMeasurements,
      latestMeasurement,
      oldestMeasurement,
      snapshots,
    ] = await Promise.all([
      this.onboardingRepository.findProfile(userId),
      this.onboardingRepository.findInitialPlan(userId),
      this.readSessions(userId, previous.from, period.to, timeZone),
      this.readNutritionDays(userId, previous.from, period.to, timeZone),
      this.missionRepository.listProgressBetween(userId, previous.from, period.to),
      this.missionRepository.findStreak(userId),
      this.bodyRepository.listMeasurements(userId, window.from, window.to, null),
      this.bodyRepository.findLatestMeasurement(userId),
      this.bodyRepository.findOldestMeasurement(userId),
      this.      healthRepository?.listSnapshotsBetween(
        userId,
        previous.from,
        period.to,
      ) ?? Promise.resolve([]),
    ]);

    const daysPerWeek = plan?.data.training.daysPerWeek ?? 3;
    const durationMinutes = plan?.data.training.sessionMinutes ?? 45;

    const [slots, outcomes, loadDays, programWeekIndex] = await Promise.all([
      this.readProgramSlots(userId, daysPerWeek, durationMinutes),
      this.readSlotOutcomes(userId, period),
      this.readLoadDays(userId, period.to, timeZone),
      this.readProgramWeekIndex(userId, period),
    ]);

    const missionDays: WeeklyMissionDay[] = missionRows.map((row) => ({
      date: row.date,
      completedMissions: row.completedMissionCount,
      totalMissions: row.totalMissionCount,
      perfectDay: row.perfectDay,
      earnedXp: row.earnedXp,
    }));

    const bodyMeasurements: WeeklyBodyMeasurement[] = [];

    for (const measurement of windowMeasurements) {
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

    // The last and the first weights of the whole history, each one row.
    const currentWeightKg = latestMeasurement?.weightKg ?? null;

    const goalStartWeightKg =
      profile?.data.weightKg ?? oldestMeasurement?.weightKg ?? null;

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
      mealPhotos: await this.readMealPhotos(
        userId,
        period.from,
        period.to,
        timeZone,
      ),
      // The target that was in force is the one of the last snapshot of the
      // period. The plan is the baseline, and it is the fallback of a user
      // who never had an event.
      targetCalories:
        this.lastTargetOfPeriod(snapshots, period)?.calories ??
        plan?.data.nutrition?.dailyCalories ??
        null,
      targetProteinGrams:
        this.lastTargetOfPeriod(snapshots, period)?.proteinGrams ??
        plan?.data.nutrition?.proteinGrams ??
        null,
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
      // The recovery of the week is the recovery of the last snapshot of the
      // period. A user who never had an event has no state, and the report
      // says so instead of guessing one.
      recoveryState: this.recoveryOfPeriod(snapshots, period),
      averageSleepMinutes: null,
      // AIVO has no source of sleep yet, so the target comes from the
      // questionnaire and the measurement stays missing.
      sleepTargetMinutes: this.sleepTargetMinutes(
        profile?.data.sleepRange ?? null,
      ),
      recoveryMissingInputs: ["sleep", "soreness", "energy"],
      programSlots: slots,
      slotOutcomes: outcomes,
      programWeekIndex,
      loadDays,
      depth,
    };
  }

  /**
   * The target that was in force at the end of a period.
   *
   * The snapshot is the conclusion of the engine at a moment, so the last
   * snapshot of the period carries the target the user actually followed.
   */
  private lastTargetOfPeriod(
    snapshots: HealthSnapshotRow[],
    period: { from: string; to: string },
  ): HealthSnapshotNutritionTarget | null {
    const ofPeriod = snapshots.filter(
      (snapshot) =>
        snapshot.date >= period.from &&
        snapshot.date <= period.to &&
        snapshot.nutritionTarget !== null,
    );

    const last = ofPeriod[ofPeriod.length - 1] ?? null;

    return last?.nutritionTarget ?? null;
  }

  /**
   * The recovery of a period.
   *
   * The recovery is the one of the last snapshot of the period. A period
   * without a snapshot has no recovery, and the report says so.
   */
  private recoveryOfPeriod(
    snapshots: HealthSnapshotRow[],
    period: { from: string; to: string },
  ): WeeklyReportEngineInput["recoveryState"] {
    const ofPeriod = snapshots.filter(
      (snapshot) =>
        snapshot.date >= period.from && snapshot.date <= period.to,
    );

    const last = ofPeriod[ofPeriod.length - 1] ?? null;

    switch (last?.recovery) {
      case "GOOD":
        return "mostly_ready";
      case "MODERATE":
        return "moderate_recovery_needed";
      case "LOW":
        return "recovery_recommended";
      default:
        return "insufficient_data";
    }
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
    const window = momentWindow(from, to);
    const rows = await this.coachRepository.listSessions(
      userId,
      window.from,
      window.to,
    );

    // The exercises of every session in one read, instead of one read per
    // session.
    const allExercises = await this.coachRepository.listExercisesForSessions(
      rows.map((row) => row.id),
    );
    const exercisesBySession = new Map<string, WorkoutExerciseRow[]>();
    for (const exercise of allExercises) {
      const list = exercisesBySession.get(exercise.sessionId) ?? [];
      list.push(exercise);
      exercisesBySession.set(exercise.sessionId, list);
    }

    const sessions: WeeklySessionInput[] = [];

    for (const row of rows) {
      const date = this.localDate(row.completedAt, timeZone);

      if (!date || date < from || date > to) {
        continue;
      }

      const exercises = exercisesBySession.get(row.id) ?? [];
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
   * The meals of the week that have a photo.
   *
   * A meal without a photo, and a meal of a plan that does not carry the
   * feature, are not in the list: only a scanned meal has one.
   */
  private async readMealPhotos(
    userId: string,
    from: string,
    to: string,
    timeZone: string,
  ): Promise<AnalysisMealPhoto[]> {
    const window = momentWindow(from, to);
    const meals = await this.nutritionRepository.listMealsBetween(
      userId,
      window.from,
      window.to,
    );

    const candidates = meals.filter((meal) => {
      if (!meal.photoKey) {
        return false;
      }

      const date = this.localDate(meal.consumedAt, timeZone);

      return date !== null && date >= from && date <= to;
    });

    if (candidates.length === 0) {
      return [];
    }

    const names = await this.nutritionRepository.listFirstMealFoodNames(
      candidates.map((meal) => meal.id),
    );

    return candidates
      .map((meal) => ({
        mealId: meal.id,
        date: this.localDate(meal.consumedAt, timeZone) ?? "",
        type: meal.type,
        name: names.get(meal.id) ?? "",
        calories: meal.nutrition.calories,
        aiCalories: meal.aiNutrition?.calories ?? null,
      }))
      .sort((left, right) => right.date.localeCompare(left.date));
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
    const window = momentWindow(from, to);
    const meals = await this.nutritionRepository.listMealsBetween(
      userId,
      window.from,
      window.to,
    );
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
   * The load of every day of the window.
   *
   * The window is the 28 days the workload ratio needs, so the ratio of the
   * report is never built on a week.
   */
  private async readLoadDays(
    userId: string,
    to: string,
    timeZone: string,
  ): Promise<LoadDayInput[]> {
    const from = addDays(to, -28);

    const rows = await this.coachRepository.listSessions(userId, from, null);

    const byDay = new Map<string, number>();

    for (const row of rows) {
      const date = this.localDate(row.completedAt, timeZone);

      if (!date || date > to) {
        continue;
      }

      const minutes = row.durationSeconds / 60;
      const load =
        row.perceivedExertion !== null
          ? minutes * row.perceivedExertion
          : minutes * 5;

      byDay.set(date, (byDay.get(date) ?? 0) + load);
    }

    return [...byDay.entries()]
      .map(([date, load]) => ({ date, load }))
      .sort((left, right) => left.date.localeCompare(right.date));
  }

  /**
   * The outcomes of the slots of the program of the week.
   *
   * The outcome is what the user did against the slot the program prescribed.
   * Without a program there is no outcome, and the progression is empty.
   */
  private async readSlotOutcomes(
    userId: string,
    period: { from: string; to: string },
  ): Promise<WeeklySlotOutcome[]> {
    const rows = await this.coachRepository.listSessions(
      userId,
      momentWindow(period.from, period.to).from,
      momentWindow(period.from, period.to).to,
    );

    if (rows.length === 0) {
      return [];
    }

    const exercises = await this.coachRepository.listExercisesForSessions(
      rows.map((row) => row.id),
    );

    const byExercise = new Map<ExerciseId, { sets: number; validReps: number }>();

    for (const exercise of exercises) {
      const current = byExercise.get(exercise.exerciseId) ?? {
        sets: 0,
        validReps: 0,
      };

      byExercise.set(exercise.exerciseId, {
        sets: current.sets + exercise.sets,
        validReps: current.validReps + exercise.validReps,
      });
    }

    const outcomes: WeeklySlotOutcome[] = [...byExercise.entries()].map(
      ([exerciseId, totals]) => ({
        exerciseId,
        sets: totals.sets,
        validReps: totals.validReps,
      }),
    );

    return outcomes;
  }

  /**
   * The slots of the program of the user.
   *
   * The slots are the baseline the progression moves. They are the slots of
   * every day of the template, without duplicates, so the progression speaks
   * about an exercise once.
   */
  private async readProgramSlots(
    userId: string,
    daysPerWeek: number,
    durationMinutes: number,
  ): Promise<ProgramSlot[]> {
    if (!this.program) {
      return [];
    }

    const days = await this.program.days({
      userId,
      daysPerWeek,
      durationMinutes,
      recovery: "MODERATE",
    });

    const byExercise = new Map<string, ProgramSlot>();

    for (const day of days) {
      for (const slot of day.slots) {
        if (!byExercise.has(slot.exerciseId)) {
          byExercise.set(slot.exerciseId, slot);
        }
      }
    }

    return [...byExercise.values()];
  }

  /**
   * The index of the week of the program of the user.
   *
   * The index is zero for the first week of the program, and it decides the
   * deload weeks. Without a session there is no index, and the week is
   * treated as the first one.
   */
  private async readProgramWeekIndex(
    userId: string,
    period: { from: string; to: string },
  ): Promise<number> {
    const rows = await this.coachRepository.listSessions(userId, null, null);

    if (rows.length === 0) {
      return 0;
    }

    const first = rows
      .map((row) => row.completedAt)
      .sort((left, right) => left.localeCompare(right))[0];

    if (!first) {
      return 0;
    }

    const start = startOfWeek(first.slice(0, 10));
    const current = startOfWeek(period.from);

    const weeks = Math.floor(
      (Date.parse(`${current}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) /
        (7 * 24 * 60 * 60 * 1000),
    );

    return Math.max(0, weeks);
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
      depth: row.depth,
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
      content: storedContent(row.content),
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
