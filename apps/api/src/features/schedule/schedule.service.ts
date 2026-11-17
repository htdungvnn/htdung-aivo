import {
  buildDayPlan,
  detectConflicts,
  distributeTrainingDays,
  findAvailableSlot,
  formatScheduleTime,
  parseScheduleTime,
  settleMissedItems,
  summarizeScheduleDay,
  summarizeScheduleWeek,
  weekdayOf,
  weekDays,
  type ScheduleDayInput,
  type SchedulePlanItem,
  type ScheduleRecoveryState,
} from "@aivo/analytics";
import type {
  ScheduleConflict,
  ScheduleDay,
  ScheduleDayResponse,
  ScheduleItem,
  ScheduleItemStatus,
  SchedulePreferences,
  ScheduleSuggestion,
  ScheduleWeekResponse,
} from "@aivo/types";
import {
  createScheduleItemSchema,
  moveScheduleItemSchema,
  schedulePreferencesSchema,
  scheduleQuerySchema,
  skipScheduleItemSchema,
  updateScheduleItemSchema,
  type CreateScheduleItemInput,
  type MoveScheduleItemInput,
  type SchedulePreferencesInput,
  type ScheduleQueryInput,
  type SkipScheduleItemInput,
  type UpdateScheduleItemInput,
} from "@aivo/validation";

import type {
  BodyRepository,
  CoachRepository,
  MissionRepository,
  OnboardingRepository,
  ScheduleItemRow,
  SchedulePreferenceRow,
  ScheduleRepository,
} from "../../db/types";

import type { FeatureGuard } from "../billing/billing.guard";
import { SubscriptionError } from "../billing/billing.errors";
import type { ScheduleAiProvider } from "./schedule.ai.provider";
import type { ScheduleConfig } from "./schedule.config";
import { ScheduleError } from "./schedule.errors";

/**
 * The dependencies of the schedule service.
 *
 * The schedule feature never owns primary data: it reads the plan and the
 * profile of the onboarding feature, the sessions of the coach feature and
 * the measurements of the body feature to decide whether the recovery of the
 * user allows a full session.
 */
export type ScheduleServiceDependencies = {
  repository: ScheduleRepository;
  onboardingRepository: OnboardingRepository;
  missionRepository: MissionRepository;
  coachRepository: CoachRepository;
  bodyRepository: BodyRepository;
  /** The model that rewrites the wording, when it is available. */
  aiProvider: ScheduleAiProvider | null;
  config: ScheduleConfig;
  /** The moment the service considers to be now. */
  now: () => Date;
  /**
   * The guard of the paid features.
   *
   * The wording of an activity costs an inference, so it is metered. The
   * guard is optional so that the service stays usable without billing.
   */
  guard?: FeatureGuard | null;
};

/** The request of the endpoints of the schedule. */
export type ScheduleRequest = {
  timeZone: string;
  /** The first day of the week, as `YYYY-MM-DD`. */
  from: string | null;
};

/** The request of the endpoint of the preferences. */
export type SchedulePreferencesRequest = SchedulePreferencesInput;

/**
 * The error of an invalid request of the schedule feature.
 *
 * The routes catch it and answer with a 400 before any data is read.
 */
export class ScheduleRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScheduleRequestError";
  }
}

/**
 * The service of the schedule.
 *
 * The service owns the schedule of a user: it reads the preferences, hands
 * them to the deterministic engine of `@aivo/analytics`, stores the result
 * and maps it onto the contracts of the clients.
 *
 * The model never produces a time, a duration or a day. It may rewrite the
 * wording of an explanation, and the deterministic wording stays in place
 * when the model is unavailable.
 */
export class ScheduleService {
  private readonly repository: ScheduleRepository;
  private readonly onboardingRepository: OnboardingRepository;
  private readonly missionRepository: MissionRepository;
  private readonly coachRepository: CoachRepository;
  private readonly bodyRepository: BodyRepository;
  private readonly aiProvider: ScheduleAiProvider | null;
  private readonly config: ScheduleConfig;
  private readonly now: () => Date;
  private readonly guard: FeatureGuard | null;

  constructor(dependencies: ScheduleServiceDependencies) {
    this.repository = dependencies.repository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.missionRepository = dependencies.missionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.bodyRepository = dependencies.bodyRepository;
    this.aiProvider = dependencies.aiProvider;
    this.config = dependencies.config;
    this.now = dependencies.now;
    this.guard = dependencies.guard ?? null;
  }

  /**
   * Read the request of the endpoints of the schedule.
   */
  parseRequest(query: Record<string, string | undefined>): ScheduleRequest {
    const parsed = scheduleQuerySchema.safeParse(query);

    if (!parsed.success) {
      throw new ScheduleRequestError(
        parsed.error.issues[0]?.message ?? "The query is invalid.",
      );
    }

    const input: ScheduleQueryInput = parsed.data;

    return {
      timeZone: input.tz ?? this.config.defaultTimeZone,
      from: input.from ?? null,
    };
  }

  /**
   * Read the body of the endpoint of the preferences.
   */
  parsePreferencesRequest(
    body: unknown,
  ): SchedulePreferencesRequest {
    const parsed = schedulePreferencesSchema.safeParse(body);

    if (!parsed.success) {
      throw new ScheduleRequestError(
        parsed.error.issues[0]?.message ?? "The body is invalid.",
      );
    }

    return parsed.data;
  }

  /**
   * Read the body of the endpoint that creates an activity.
   */
  parseCreateRequest(body: unknown): CreateScheduleItemInput {
    const parsed = createScheduleItemSchema.safeParse(body);

    if (!parsed.success) {
      throw new ScheduleRequestError(
        parsed.error.issues[0]?.message ?? "The body is invalid.",
      );
    }

    return parsed.data;
  }

  /**
   * Read the body of the endpoint that updates an activity.
   */
  parseUpdateRequest(body: unknown): UpdateScheduleItemInput {
    const parsed = updateScheduleItemSchema.safeParse(body);

    if (!parsed.success) {
      throw new ScheduleRequestError(
        parsed.error.issues[0]?.message ?? "The body is invalid.",
      );
    }

    return parsed.data;
  }

  /**
   * Read the body of the endpoint that moves an activity.
   */
  parseMoveRequest(body: unknown): MoveScheduleItemInput {
    const parsed = moveScheduleItemSchema.safeParse(body);

    if (!parsed.success) {
      throw new ScheduleRequestError(
        parsed.error.issues[0]?.message ?? "The body is invalid.",
      );
    }

    return parsed.data;
  }

  /**
   * Read the body of the endpoint that skips an activity.
   */
  parseSkipRequest(body: unknown): SkipScheduleItemInput {
    const parsed = skipScheduleItemSchema.safeParse(body);

    if (!parsed.success) {
      throw new ScheduleRequestError(
        parsed.error.issues[0]?.message ?? "The body is invalid.",
      );
    }

    return parsed.data;
  }

  /**
   * The schedule of the day of the user.
   *
   * The day is planned when it has no plan yet, and the activities whose
   * moment passed are settled first, so the user never sees an activity
   * that is still marked as planned after it ended.
   */
  async getToday(
    userId: string,
    request: ScheduleRequest,
  ): Promise<ScheduleDayResponse> {
    const now = this.now();
    const today = this.localDate(now, request.timeZone);

    await this.settleEndedDays(userId, request.timeZone, today);

    const items = await this.ensureDayPlan(userId, today, request.timeZone);

    return {
      date: today,
      weekday: weekdayOf(today),
      timezone: request.timeZone,
      items: items.map((item) => this.toItem(item)),
      summary: summarizeScheduleDay(items.map((item) => this.toPlanItem(item))),
      conflicts: detectConflicts(items.map((item) => this.toPlanItem(item))),
      updatedAt: now.toISOString(),
    };
  }

  /**
   * The schedule of the week of the user.
   *
   * The week starts on the Monday of the day the user lives in, unless the
   * client asks for another first day.
   */
  async getWeek(
    userId: string,
    request: ScheduleRequest,
  ): Promise<ScheduleWeekResponse> {
    const now = this.now();
    const today = this.localDate(now, request.timeZone);
    const from = request.from ?? this.startOfWeek(today);
    const to = weekDays(from)[6]!;

    await this.settleEndedDays(userId, request.timeZone, today);

    const days: ScheduleDay[] = [];
    const conflicts: ScheduleConflict[] = [];
    const planOfWeek: SchedulePlanItem[][] = [];

    for (const date of weekDays(from)) {
      const items = await this.ensureDayPlan(userId, date, request.timeZone);
      const planOfDay = items.map((item) => this.toPlanItem(item));

      planOfWeek.push(planOfDay);

      days.push({
        date,
        weekday: weekdayOf(date),
        items: items.map((item) => this.toItem(item)),
        summary: summarizeScheduleDay(planOfDay),
      });

      conflicts.push(...detectConflicts(planOfDay));
    }

    return {
      from,
      to,
      timezone: request.timeZone,
      days,
      // The totals of the week are counted by the engine, so the clients
      // show them and never count the days themselves.
      summary: summarizeScheduleWeek(planOfWeek),
      conflicts,
      updatedAt: now.toISOString(),
    };
  }

  /**
   * The preferences of the schedule of the user.
   *
   * A user who never touched the preferences gets the defaults, so the
   * settings screen always shows something.
   */
  async getPreferences(userId: string): Promise<{
    preferences: SchedulePreferences;
  }> {
    const row = await this.repository.findPreferences(userId);

    return { preferences: this.toPreferences(row) };
  }

  /**
   * Store the preferences of the schedule of the user.
   */
  async savePreferences(
    userId: string,
    request: SchedulePreferencesRequest,
  ): Promise<{ preferences: SchedulePreferences }> {
    const current = this.toPreferences(
      await this.repository.findPreferences(userId),
    );

    const merged: SchedulePreferences = {
      availability: request.availability ?? current.availability,
      preferredWorkoutTime:
        request.preferredWorkoutTime ?? current.preferredWorkoutTime,
      workoutDurationMinutes:
        request.workoutDurationMinutes ?? current.workoutDurationMinutes,
      workoutsPerWeek: request.workoutsPerWeek ?? current.workoutsPerWeek,
      preferredRestDay:
        request.preferredRestDay === undefined
          ? current.preferredRestDay
          : request.preferredRestDay,
      wakeUpTime: request.wakeUpTime ?? current.wakeUpTime,
      sleepTime: request.sleepTime ?? current.sleepTime,
      mealTimes: request.mealTimes ?? current.mealTimes,
      timezone: request.timezone ?? current.timezone,
    };

    const row = await this.repository.savePreferences({
      userId,
      availability: merged.availability,
      preferredWorkoutTime: merged.preferredWorkoutTime,
      workoutDurationMinutes: merged.workoutDurationMinutes,
      workoutsPerWeek: merged.workoutsPerWeek,
      preferredRestDay: merged.preferredRestDay,
      wakeUpTime: merged.wakeUpTime,
      sleepTime: merged.sleepTime,
      mealTimes: merged.mealTimes,
      timezone: merged.timezone,
      now: this.now().toISOString(),
    });

    return { preferences: this.toPreferences(row) };
  }

  /**
   * Add an activity to the schedule of the user.
   *
   * The activity is placed where the user asked for it. The service answers
   * with the conflicts the activity creates and with the suggestion of the
   * engine, so the user can decide instead of being corrected.
   */
  async createItem(
    userId: string,
    request: CreateScheduleItemInput,
  ): Promise<{
    item: ScheduleItem;
    conflicts: ScheduleConflict[];
    suggestion: ScheduleSuggestion | null;
  }> {
    const end = parseScheduleTime(request.startTime);

    if (end === null) {
      throw new ScheduleError(
        "INVALID_REQUEST",
        "The start of the activity is invalid.",
        400,
      );
    }

    const endTime = formatScheduleTime(end + request.durationMinutes);
    const now = this.now().toISOString();
    const id = this.buildItemId(userId, request.date, now);

    await this.repository.saveItems([
      {
        id,
        userId,
        date: request.date,
        type: request.type,
        titleKey: null,
        title: request.title,
        description: request.description ?? null,
        startTime: request.startTime,
        endTime,
        durationMinutes: request.durationMinutes,
        priority: request.priority ?? "NORMAL",
        status: "PLANNED",
        source: "USER",
        relatedEntityId: request.relatedEntityId ?? null,
      isLocked: request.isLocked ?? false,
      reason: "USER_REQUEST",
      explanation: null,
      metadata: null,
      now,
    },
  ]);

    const stored = await this.repository.findItem(userId, id);

    if (!stored) {
      throw new ScheduleError(
        "SCHEDULE_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }

    const items = await this.repository.listItems(userId, request.date);
    const conflicts = detectConflicts(
      items.map((row) => this.toPlanItem(row)),
    );

    return {
      item: this.toItem(stored),
      conflicts,
      suggestion: await this.suggestionFor(userId, stored),
    };
  }

  /**
   * Update an activity of the schedule of the user.
   *
   * A locked activity is never moved by the engine, but the user may still
   * edit it: the lock protects the activity from the automation, not from
   * its owner.
   */
  async updateItem(
    userId: string,
    itemId: string,
    request: UpdateScheduleItemInput,
  ): Promise<{ item: ScheduleItem; conflicts: ScheduleConflict[] }> {
    const row = await this.repository.findItem(userId, itemId);

    if (!row) {
      throw new ScheduleError(
        "SCHEDULE_ITEM_NOT_FOUND",
        "This activity does not exist.",
        404,
      );
    }

    const startTime = request.startTime ?? row.startTime;
    const durationMinutes = request.durationMinutes ?? row.durationMinutes;

    const start = parseScheduleTime(startTime);

    if (start === null) {
      throw new ScheduleError(
        "INVALID_REQUEST",
        "The start of the activity is invalid.",
        400,
      );
    }

    const now = this.now().toISOString();

    const updated = await this.repository.updateItem({
      ...this.toSaveInput(row),
      title: request.title ?? row.title,
      description:
        request.description === undefined
          ? row.description
          : request.description,
      startTime,
      endTime: formatScheduleTime(start + durationMinutes),
      durationMinutes,
      priority: request.priority ?? row.priority,
      status: request.status ?? row.status,
      isLocked: request.isLocked ?? row.isLocked,
      now,
    });

    const items = await this.repository.listItems(userId, row.date);
    const conflicts = detectConflicts(
      items.map((candidate) => this.toPlanItem(candidate)),
    );

    return { item: this.toItem(updated), conflicts };
  }

  /**
   * Move an activity to another day or to another moment.
   *
   * The activity keeps its identity and its content: only the day and the
   * moment change. A locked activity is never moved.
   */
  async moveItem(
    userId: string,
    itemId: string,
    request: MoveScheduleItemInput,
  ): Promise<{ item: ScheduleItem; conflicts: ScheduleConflict[] }> {
    const row = await this.repository.findItem(userId, itemId);

    if (!row) {
      throw new ScheduleError(
        "SCHEDULE_ITEM_NOT_FOUND",
        "This activity does not exist.",
        404,
      );
    }

    if (row.isLocked) {
      throw new ScheduleError(
        "SCHEDULE_LOCKED",
        "This activity is locked and cannot be moved.",
        409,
      );
    }

    const start = parseScheduleTime(request.startTime);

    if (start === null) {
      throw new ScheduleError(
        "INVALID_REQUEST",
        "The start of the activity is invalid.",
        400,
      );
    }

    const now = this.now().toISOString();

    const updated = await this.repository.updateItem({
      ...this.toSaveInput(row),
      date: request.date,
      startTime: request.startTime,
      endTime: formatScheduleTime(start + row.durationMinutes),
      status: "RESCHEDULED",
      now,
    });

    const items = await this.repository.listItems(userId, request.date);
    const conflicts = detectConflicts(
      items.map((candidate) => this.toPlanItem(candidate)),
    );

    return { item: this.toItem(updated), conflicts };
  }

  /**
   * Skip an activity of the schedule of the user.
   *
   * A skipped activity is never rescheduled automatically: the engine
   * proposes a new moment, and the user decides.
   */
  async skipItem(
    userId: string,
    itemId: string,
    request: SkipScheduleItemInput,
  ): Promise<{
    item: ScheduleItem;
    conflicts: ScheduleConflict[];
    suggestion: ScheduleSuggestion | null;
  }> {
    const row = await this.repository.findItem(userId, itemId);

    if (!row) {
      throw new ScheduleError(
        "SCHEDULE_ITEM_NOT_FOUND",
        "This activity does not exist.",
        404,
      );
    }

    if (row.status === "COMPLETED") {
      throw new ScheduleError(
        "SCHEDULE_ITEM_ALREADY_COMPLETED",
        "This activity is already completed.",
        409,
      );
    }

    const now = this.now().toISOString();

    const updated = await this.repository.updateItem({
      ...this.toSaveInput(row),
      status: "SKIPPED",
      metadata: {
        ...(row.metadata ?? {}),
        skipReason: request.reason ?? "OTHER",
      },
      now,
    });

    const items = await this.repository.listItems(userId, row.date);
    const conflicts = detectConflicts(
      items.map((candidate) => this.toPlanItem(candidate)),
    );

    return {
      item: this.toItem(updated),
      conflicts,
      suggestion: await this.suggestionFor(userId, updated),
    };
  }

  /**
   * Plan a day when it has no plan yet.
   *
   * The plan is generated by the deterministic engine and stored, so the day
   * is reproducible and the user never sees a different plan twice for the
   * same day.
   */
  private async ensureDayPlan(
    userId: string,
    date: string,
    timeZone: string,
  ): Promise<ScheduleItemRow[]> {
    const stored = await this.repository.listItems(userId, date);

    if (stored.length > 0) {
      return stored;
    }

    const preferences = this.toPreferences(
      await this.repository.findPreferences(userId),
    );

    const existing = await this.readUserItems(userId, date, timeZone);
    const recovery = await this.recoveryState(userId, timeZone);
    const plan = await this.buildDayPlan(
      userId,
      date,
      preferences,
      recovery,
      existing,
    );

    const now = this.now().toISOString();
    const inputs = [];

    for (const item of plan) {
      inputs.push({
        ...this.toSaveInputFromPlan(item),
        userId,
        explanation: await this.explanationFor(
          userId,
          item,
          preferences,
          recovery,
        ),
        now,
      });
    }

    await this.repository.saveItems(inputs);

    return this.repository.listItems(userId, date);
  }

  /**
   * The wording of the explanation of an activity.
   *
   * The wording comes from the model when it is available, and it never
   * replaces the deterministic reason: it explains the reason, it never
   * becomes the reason. A missing model leaves the explanation empty and the
   * client renders the reason of the engine.
   */
  private async explanationFor(
    userId: string,
    item: SchedulePlanItem,
    preferences: SchedulePreferences,
    recovery: ScheduleRecoveryState,
  ): Promise<string | null> {
    if (!this.aiProvider || !item.reason) {
      return null;
    }

    // The wording costs an inference, so the quota is reserved before it runs
    // and released when it fails.
    //
    // The wording is optional: a plan without it is still the plan. A locked
    // feature or an exhausted quota therefore leaves the explanation empty
    // instead of failing the day. The Free plan carries one wording a week
    // and a day has several activities, so the refusal used to fail the
    // whole schedule of every Free user.
    let reservation: Awaited<ReturnType<FeatureGuard["reserve"]>> | null = null;

    if (this.guard) {
      try {
        reservation = await this.guard.reserve(userId, "AI_SCHEDULE");
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return null;
        }

        throw error;
      }
    }

    try {
      const content = await this.aiProvider.rewrite({
        date: item.date,
        type: item.type,
        startTime: item.startTime,
        durationMinutes: item.durationMinutes,
        reason: item.reason,
        workoutsPerWeek: preferences.workoutsPerWeek,
        recovery,
        preferredWorkoutTime: preferences.preferredWorkoutTime,
        locale: this.config.explanationLocale,
      });

      await reservation?.commit();

      return content?.explanation ?? null;
    } catch (error) {
      await reservation?.release();
      throw error;
    }
  }

  /**
   * Build the plan of a day with the engine.
   */
  private async buildDayPlan(
    userId: string,
    date: string,
    preferences: SchedulePreferences,
    recovery: ScheduleRecoveryState,
    existing: SchedulePlanItem[],
  ): Promise<SchedulePlanItem[]> {
    const distribution = distributeTrainingDays({
      from: date,
      preferences,
      workoutsPerWeek: this.workoutsPerWeek(preferences),
    });

    const input: ScheduleDayInput = {
      userId,
      date,
      weekday: weekdayOf(date),
      preferences,
      trainingDays: distribution.trainingDays,
      recovery,
      existingItems: existing,
    };

    return buildDayPlan(input);
  }

  /**
   * The number of sessions the user trains in a week.
   *
   * The plan of the user owns the number of sessions, so the preferences
   * only decide the preferred moment of the session.
   */
  private workoutsPerWeek(preferences: SchedulePreferences): number {
    return preferences.workoutsPerWeek;
  }

  /**
   * The recovery state of the user.
   *
   * The state comes from the data the product already owns: the load of the
   * last sessions of the coach feature. A missing measurement never becomes
   * a bad state: it becomes a neutral one.
   */
  private async recoveryState(
    userId: string,
    timeZone: string,
  ): Promise<ScheduleRecoveryState> {
    const sessions = await this.coachRepository.listSessions(
      userId,
      null,
      null,
    );

    if (sessions.length === 0) {
      return "MODERATE";
    }

    const today = this.localDate(this.now(), timeZone);
    const recent = sessions.filter(
      (session) => this.localDateOf(session.completedAt, timeZone) >= today,
    );

    if (recent.length === 0) {
      return "MODERATE";
    }

    const minutes = recent.reduce(
      (sum, session) => sum + session.durationSeconds / 60,
      0,
    );

    if (minutes >= 90) {
      return "LOW";
    }

    if (minutes >= 45) {
      return "MODERATE";
    }

    return "GOOD";
  }

  /**
   * The activities the user created and locked on a day.
   *
   * The engine never places an activity on top of them, so they are read
   * before the plan of the day is built.
   */
  private async readUserItems(
    userId: string,
    date: string,
    _timeZone: string,
  ): Promise<SchedulePlanItem[]> {
    const rows = await this.repository.listItems(userId, date);

    return rows
      .filter((row) => row.source === "USER" || row.isLocked)
      .map((row) => this.toPlanItem(row));
  }

  /**
   * Settle the days that ended.
   *
   * A day is settled when it ended and it was never settled before. The
   * settlement uses the activities of the day, so a user who planned a day
   * and never opened the app still sees the day as it really was.
   */
  private async settleEndedDays(
    userId: string,
    timeZone: string,
    today: string,
  ): Promise<boolean> {
    const lookback = this.config.settlementLookbackDays;
    const from = this.addDays(today, -(lookback - 1));

    const rows = await this.repository.listItemsBetween(userId, from, today);

    const now = this.now();
    const nowIso = now.toISOString();
    const currentTime = this.localTime(now, timeZone);

    let changed = false;

    for (const date of new Set(rows.map((row) => row.date))) {
      if (date >= today) {
        continue;
      }

      const items = rows
        .filter((row) => row.date === date)
        .map((row) => this.toPlanItem(row));

      const settled = settleMissedItems(items, currentTime);

      if (settled.missed === 0) {
        continue;
      }

      for (const item of settled.items) {
        const row = rows.find((candidate) => candidate.id === item.id);

        if (!row || row.status === item.status) {
          continue;
        }

        await this.repository.updateItem({
          ...this.toSaveInput(row),
          status: item.status,
          now: nowIso,
        });

        changed = true;
      }
    }

    return changed;
  }

  /**
   * The suggestion of the engine for an activity.
   *
   * The suggestion is the first free window of the next day that fits the
   * activity. It is a proposal, never an automatic move.
   */
  private async suggestionFor(
    userId: string,
    item: ScheduleItemRow,
  ): Promise<ScheduleSuggestion | null> {
    const preferences = this.toPreferences(
      await this.repository.findPreferences(userId),
    );

    const next = this.addDays(item.date, 1);
    const weekday = weekdayOf(next);

    const windows = preferences.availability[weekday] ?? [];

    if (windows.length === 0) {
      return null;
    }

    const busy = (
      await this.repository.listItems(userId, next)
    ).map((candidate) => ({
      start: candidate.startTime,
      end: candidate.endTime,
    }));

    const slot = findAvailableSlot(windows, item.durationMinutes, busy);

    return slot ? { startTime: slot.start, endTime: slot.end } : null;
  }

  /**
   * The defaults of the preferences of a user who never touched them.
   *
   * The defaults describe a user who works during the day and trains in the
   * evening: the most common shape of a day of AIVO.
   */
  private defaultPreferences(): SchedulePreferences {
    const evening = [{ start: "18:00", end: "21:00" }];

    return {
      availability: [
        evening,
        evening,
        evening,
        evening,
        evening,
        [{ start: "08:00", end: "12:00" }],
        [{ start: "09:00", end: "11:00" }],
      ],
      preferredWorkoutTime: "EVENING",
      workoutDurationMinutes: 45,
      workoutsPerWeek: 3,
      preferredRestDay: 3,
      wakeUpTime: "07:00",
      sleepTime: "23:00",
      mealTimes: {
        breakfast: "07:30",
        lunch: "12:30",
        dinner: "20:00",
      },
      timezone: this.config.defaultTimeZone,
    };
  }

  /**
   * Map a row of the preference table onto the preferences of the contract.
   */
  private toPreferences(row: SchedulePreferenceRow | null): SchedulePreferences {
    if (!row) {
      return this.defaultPreferences();
    }

    return {
      availability: row.availability,
      preferredWorkoutTime: row.preferredWorkoutTime,
      workoutDurationMinutes: row.workoutDurationMinutes,
      workoutsPerWeek: row.workoutsPerWeek,
      preferredRestDay: row.preferredRestDay,
      wakeUpTime: row.wakeUpTime,
      sleepTime: row.sleepTime,
      mealTimes: row.mealTimes,
      timezone: row.timezone,
    };
  }

  /**
   * Map a row of the schedule table onto the activity of the contract.
   */
  private toItem(row: ScheduleItemRow): ScheduleItem {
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
   * Map a row of the schedule table onto the activity of the engine.
   */
  private toPlanItem(row: ScheduleItemRow): SchedulePlanItem {
    return {
      id: row.id,
      date: row.date,
      type: row.type,
      titleKey: row.titleKey ?? "schedule.item.other",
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
      metadata: row.metadata,
    };
  }

  /**
   * Map a row of the schedule table onto the input of the repository.
   */
  private toSaveInput(row: ScheduleItemRow) {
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
    };
  }

  /**
   * Map an activity of the engine onto the input of the repository.
   */
  private toSaveInputFromPlan(item: SchedulePlanItem) {
    return {
      id: item.id,
      userId: "",
      date: item.date,
      type: item.type,
      titleKey: item.titleKey,
      title: item.title,
      description: item.description,
      startTime: item.startTime,
      endTime: item.endTime,
      durationMinutes: item.durationMinutes,
      priority: item.priority,
      status: item.status,
      source: item.source,
      relatedEntityId: item.relatedEntityId,
      isLocked: item.isLocked,
      reason: item.reason,
      explanation: null,
      metadata: item.metadata,
    };
  }
  /**
   * The identifier of an activity the user creates.
   *
   * The identifier carries the moment of the creation, so two activities the
   * user creates on the same day never collide.
   */
  private buildItemId(userId: string, date: string, now: string): string {
    return `sch_${userId}_${date}_USER_${now.replace(/[^0-9]/g, "")}`;
  }

  /**
   * The local date of a moment.
   */
  private localDate(moment: Date, timeZone: string): string {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    return formatter.format(moment);
  }

  /**
   * The local date of a stored moment.
   *
   * A malformed moment has no date, so it never matches a day of the
   * schedule.
   */
  private localDateOf(value: string, timeZone: string): string {
    const moment = new Date(value);

    if (Number.isNaN(moment.getTime())) {
      return "";
    }

    return this.localDate(moment, timeZone);
  }

  /**
   * The local time of a moment, as `HH:mm`.
   */
  private localTime(moment: Date, timeZone: string): string {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    return formatter.format(moment);
  }

  /**
   * The Monday of the week of a day.
   */
  private startOfWeek(date: string): string {
    const weekday = weekdayOf(date);

    return this.addDays(date, -weekday);
  }

  /**
   * A day offset from a date.
   */
  private addDays(date: string, days: number): string {
    const parsed = new Date(`${date}T00:00:00Z`);

    return new Date(parsed.getTime() + days * 86_400_000)
      .toISOString()
      .slice(0, 10);
  }
}
