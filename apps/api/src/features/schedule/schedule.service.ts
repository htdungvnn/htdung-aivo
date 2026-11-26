import {
  buildDayPlan,
  detectConflicts,
  distributeTrainingDays,
  findAvailableSlot,
  formatScheduleTime,
  parseScheduleTime,
  resolveConflicts,
  settleMissedItems,
  replacementRecoveryItem,
  sessionCalories,
  SESSION_EXERCISES,
  summarizeScheduleDay,
  summarizeScheduleWeek,
  swapExercise as swapSessionExercise,
  weekdayOf,
  weekDays,
  type MuscleFamily,
  type ScheduleDayInput,
  type SchedulePlanItem,
  type ScheduleRecoveryState,
  type SessionPlan,
} from "@aivo/analytics";
import type {
  ProgramDay,
  ScheduleConflict,
  ScheduleDay,
  ScheduleDayResponse,
  ScheduleItem,
  ScheduleItemStatus,
  SchedulePreferences,
  ScheduleSuggestion,
  ScheduleWeekResponse,
  ResolveScheduleConflictsResponse,
} from "@aivo/types";
import {
  createScheduleItemSchema,
  moveScheduleItemSchema,
  resolveScheduleConflictsSchema,
  schedulePreferencesSchema,
  scheduleQuerySchema,
  skipScheduleItemSchema,
  swapScheduleExerciseSchema,
  updateScheduleItemSchema,
  type CreateScheduleItemInput,
  type SwapScheduleExerciseInput,
  type MoveScheduleItemInput,
  type SchedulePreferencesInput,
  type ScheduleQueryInput,
  type SkipScheduleItemInput,
  type UpdateScheduleItemInput,
} from "@aivo/validation";

import type {
  BodyRepository,
  CoachRepository,
  HealthRepository,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
  ScheduleItemRow,
  SchedulePreferenceRow,
  ScheduleRepository,
} from "../../db/types";

import type { FeatureGuard } from "../billing/billing.guard";
import { SubscriptionError } from "../billing/billing.errors";
import type { ProgramService } from "../program/program.service";
import type { ScheduleAiProvider } from "./schedule.ai.provider";
import type { ScheduleMealAiProvider } from "./schedule-meal.ai.provider";
import {
  mealSlotOf,
  ScheduleMealPlanner,
  type MealMetadata,
  type StoredMealSuggestion,
} from "./schedule-meals";
import type { ScheduleConfig } from "./schedule.config";
import { ScheduleError } from "./schedule.errors";

/**
 * The key of the metadata that records when the notes of an activity were
 * asked for. An activity that carries it is never sent to the model again.
 */
const NOTE_ATTEMPT_KEY = "aiNoteAttemptedAt";

/** The muscle groups a stored session trains. */
function sessionFamiliesOf(
  metadata: Record<string, unknown> | null,
): MuscleFamily[] {
  const session = metadata?.["session"] as SessionPlan | undefined;
  const families = new Set<MuscleFamily>();

  for (const block of session?.exercises ?? []) {
    for (const family of SESSION_EXERCISES[block.exerciseId]?.families ?? []) {
      families.add(family);
    }
  }

  return [...families];
}

/**
 * What the workouts the user skipped on a day say about the next one.
 *
 * A workout skipped because the user was tired or sore makes the next day
 * lighter; the sore muscles are avoided the next day.
 */
export function skipSignalsOf(items: ScheduleItemRow[]): {
  lighter: boolean;
  soreFamilies: MuscleFamily[];
} {
  const skipped = items.filter(
    (item) => item.type === "WORKOUT" && item.status === "SKIPPED",
  );
  const reasons = skipped.map((item) => item.metadata?.["skipReason"]);
  const sore = new Set<MuscleFamily>();

  for (const item of skipped) {
    const families = item.metadata?.["soreFamilies"];
    if (Array.isArray(families)) {
      for (const family of families) {
        sore.add(family as MuscleFamily);
      }
    }
  }

  return {
    lighter: reasons.includes("TIRED") || reasons.includes("SORE"),
    soreFamilies: [...sore],
  };
}

/** The kinds of activity that get a note of the model. */
const NOTED_TYPES: ReadonlySet<string> = new Set(["WORKOUT", "RECOVERY"]);

/** The largest number of notes of a day. */
const MAX_NOTES_PER_DAY = 3;

/**
 * The activities of a day that still need a note.
 *
 * Only the activities whose moment is a decision get one: a workout and a
 * recovery session. A meal, a reminder or an activity the user created is
 * explained by the reason of the engine, which costs nothing.
 */
export function itemsNeedingNotes(items: ScheduleItemRow[]): ScheduleItemRow[] {
  return items
    .filter(
      (item) =>
        NOTED_TYPES.has(item.type) &&
        item.reason !== null &&
        item.reason !== "USER_REQUEST" &&
        item.source !== "USER" &&
        item.explanation === null &&
        item.metadata?.[NOTE_ATTEMPT_KEY] === undefined,
    )
    .slice(0, MAX_NOTES_PER_DAY);
}

/**
 * The meal activities whose dish the model may pick: a slot still planned,
 * with a short list of at least two dishes, never asked before.
 */
export function mealsNeedingPick(items: ScheduleItemRow[]): ScheduleItemRow[] {
  return items.filter((item) => {
    const shortlist = item.metadata?.["shortlist"];

    return (
      item.type === "MEAL" &&
      item.status === "PLANNED" &&
      Array.isArray(shortlist) &&
      shortlist.length > 1 &&
      item.metadata?.[NOTE_ATTEMPT_KEY] === undefined
    );
  });
}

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
  /**
   * The meals of the user and the dishes shared by every user. Without it
   * the schedule suggests no dish and computes no energy.
   */
  nutritionRepository?: NutritionRepository | null;
  /**
   * The repository of the materialized health state.
   *
   * The recovery state of the user is read from the latest snapshot, so the
   * plan of the week and the state the user sees agree. It is optional so
   * that the service stays usable without the health feature.
   */
  healthRepository?: HealthRepository | null;
  /**
   * The program of the user.
   *
   * The service resolves the template of the user and adapts it to their
   * equipment, their duration and their recovery. It is optional so that the
   * schedule stays usable without the program feature.
   */
  program?: ProgramService | null;
  /** The model that writes a new dish when the data ran out. Optional. */
  mealAiProvider?: ScheduleMealAiProvider | null;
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
  /**
   * True when the Schedule screen asks for the day. It is the only request
   * that may write the AI notes of the day.
   */
  explain?: boolean;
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
  private readonly healthRepository: HealthRepository | null;
  private readonly program: ProgramService | null;
  private readonly aiProvider: ScheduleAiProvider | null;
  private readonly config: ScheduleConfig;
  private readonly now: () => Date;
  private readonly guard: FeatureGuard | null;
  private readonly meals: ScheduleMealPlanner | null;

  constructor(dependencies: ScheduleServiceDependencies) {
    this.repository = dependencies.repository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.missionRepository = dependencies.missionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.bodyRepository = dependencies.bodyRepository;
    this.healthRepository = dependencies.healthRepository ?? null;
    this.program = dependencies.program ?? null;
    this.aiProvider = dependencies.aiProvider;
    this.config = dependencies.config;
    this.now = dependencies.now;
    this.guard = dependencies.guard ?? null;
    this.meals = dependencies.nutritionRepository
      ? new ScheduleMealPlanner({
          nutritionRepository: dependencies.nutritionRepository,
          onboardingRepository: dependencies.onboardingRepository,
          mealAiProvider: dependencies.mealAiProvider ?? null,
          locale: dependencies.config.explanationLocale,
          now: dependencies.now,
          guard: dependencies.guard ?? null,
        })
      : null;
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
      explain: input.explain === "true",
    };
  }

  /**
   * Read the body of the endpoint that resolves the conflicts of a day.
   *
   * The body names the day and the timezone of the user. The engine decides
   * what moves, so the body carries no time of its own.
   */
  parseResolveRequest(body: unknown): {
    date: string;
    timeZone: string;
  } {
    const parsed = resolveScheduleConflictsSchema.safeParse(body);

    if (!parsed.success) {
      throw new ScheduleRequestError(
        parsed.error.issues[0]?.message ?? "The body is invalid.",
      );
    }

    return {
      date: parsed.data.date,
      timeZone: parsed.data.tz ?? this.config.defaultTimeZone,
    };
  }

  /**
   * Read the body of the endpoint of the preferences.
   */
  parsePreferencesRequest(
    body: unknown,
  ): SchedulePreferencesRequest {    const parsed = schedulePreferencesSchema.safeParse(body);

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
   * Read the body of the endpoint that swaps an exercise.
   */
  parseSwapRequest(body: unknown): SwapScheduleExerciseInput {
    const parsed = swapScheduleExerciseSchema.safeParse(body);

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
    options: {
      /**
       * Run a task after the response, when the Worker can wait for it.
       *
       * The notes of the day are written there, so the plan never waits for
       * a model. Without it the notes are written before the response.
       */
      defer?: (task: Promise<unknown>) => void;
    } = {},
  ): Promise<ScheduleDayResponse> {
    const now = this.now();
    const today = this.localDate(now, request.timeZone);

    await this.settleEndedDays(userId, request.timeZone, today);

    const planned = await this.ensureDayPlan(userId, today, request.timeZone);
    // Only the Schedule screen starts the notes, once a day. Home reads the
    // same day and never pays for a model call.
    const items = request.explain
      ? await this.writeTodayNotes(
          userId,
          today,
          request.timeZone,
          planned,
          options.defer,
        )
      : planned;

    const summary = summarizeScheduleDay(items.map((item) => this.toPlanItem(item)));
    const energy = this.meals
      ? (
          await this.meals.energy(
            userId,
            today,
            request.timeZone,
            summary.caloriesBurned,
          )
        ).balance
      : null;

    return {
      date: today,
      weekday: weekdayOf(today),
      timezone: request.timeZone,
      items: items.map((item) => this.toItem(item)),
      summary,
      conflicts: detectConflicts(items.map((item) => this.toPlanItem(item))),
      energy,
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
   * Resolve the conflicts of a day of the schedule of the user.
   *
   * The engine moves the activities that can move into the first free
   * window of the availability of the user. It is deterministic: no model is
   * asked and no clock is read.
   *
   * The answer carries the day as it stands after the resolution, together
   * with the conflicts the engine could not clear, so the client never has
   * to guess what happened.
   *
   * The resolution is a paid feature: it costs a unit of the quota of the
   * period, so the plan of the user decides how many days it may settle.
   * The unit is given back when nothing moved, because a day without a
   * conflict never did the work.
   */
  async resolveConflicts(
    userId: string,
    request: { date: string; timeZone: string },
  ): Promise<ResolveScheduleConflictsResponse> {
    const now = this.now();
    const date = request.date;
    const timeZone = request.timeZone;

    const reservation = await this.reserveAdaptiveSchedule(userId);

    try {
      const result = await this.settleConflicts(
        userId,
        date,
        timeZone,
        now,
      );

      if (result.movedItems === 0) {
        // Nothing moved: the day had no conflict to settle, so the unit goes
        // back to the user.
        await reservation?.release();
      } else {
        await reservation?.commit();
      }

      return result;
    } catch (error) {
      await reservation?.release();

      throw error;
    }
  }

  /**
   * Reserve one unit of the quota of the adaptive schedule.
   *
   * The reservation is optional, so the service stays usable without
   * billing. A plan that does not carry the feature, or a period whose quota
   * is used up, refuses the resolution with the code of the plan, and the
   * client shows the prompt of the upgrade.
   */
  private async reserveAdaptiveSchedule(
    userId: string,
  ): Promise<Awaited<ReturnType<FeatureGuard["reserve"]>> | null> {
    if (!this.guard) {
      return null;
    }

    return this.guard.reserve(userId, "ADAPTIVE_SCHEDULE");
  }

  /**
   * Move the activities of a day and answer with the day as it stands.
   */
  private async settleConflicts(
    userId: string,
    date: string,
    timeZone: string,
    now: Date,
  ): Promise<ResolveScheduleConflictsResponse> {
    const preferences = this.toPreferences(
      await this.repository.findPreferences(userId),
    );

    const items = await this.ensureDayPlan(userId, date, timeZone);

    const resolution = resolveConflicts({
      items: items.map((item) => this.toPlanItem(item)),
      windows: preferences.availability[weekdayOf(date)] ?? [],
    });

    /*
     * The moves are applied one by one. The engine already decided where
     * every activity goes, so the service only writes what it decided and
     * never moves an activity on its own.
     */
    for (const move of resolution.moves) {
      const row = await this.repository.findItem(userId, move.itemId);

      if (!row || row.isLocked) {
        continue;
      }

      await this.repository.updateItem({
        ...this.toSaveInput(row),
        startTime: move.startTime,
        endTime: move.endTime,
        status: "RESCHEDULED",
        now: now.toISOString(),
      });
    }

    const settled = await this.repository.listItems(userId, date);
    const planOfDay = settled.map((item) => this.toPlanItem(item));

    const day: ScheduleDayResponse = {
      date,
      weekday: weekdayOf(date),
      timezone: timeZone,
      items: settled.map((item) => this.toItem(item)),
      summary: summarizeScheduleDay(planOfDay),
      conflicts: detectConflicts(planOfDay),
      energy: null,
      updatedAt: now.toISOString(),
    };

    return {
      day,
      movedItems: resolution.moves.length,
      remainingConflicts: resolution.remainingConflicts,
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
    const reason = request.reason ?? "OTHER";
    const bodySignal =
      row.type === "WORKOUT" && (reason === "TIRED" || reason === "SORE");

    const updated = await this.repository.updateItem({
      ...this.toSaveInput(row),
      status: "SKIPPED",
      metadata: {
        ...(row.metadata ?? {}),
        skipReason: reason,
        // The muscles of the session, so tomorrow's session avoids them.
        ...(row.type === "WORKOUT" && reason === "SORE"
          ? { soreFamilies: sessionFamiliesOf(row.metadata) }
          : {}),
      },
      now,
    });

    // A tired or sore user still gets a light session at the same moment:
    // stretching instead of the workout. No model is asked.
    if (bodySignal) {
      const weight = await this.bodyRepository.findLatestMeasurement(userId);
      const recovery = replacementRecoveryItem(
        this.toPlanItem(row),
        weight?.weightKg ?? null,
      );

      await this.repository.saveItems([
        { ...this.toSaveInputFromPlan(recovery), userId, now },
      ]);
    }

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
   * Replace one exercise of a workout.
   *
   * The engine picks the replacement: never harder, not already in the
   * session, the same muscles when the catalog has one. The calories of the
   * session are recalculated. No model is asked.
   */
  async swapExercise(
    userId: string,
    itemId: string,
    request: SwapScheduleExerciseInput,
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

    const session = row.metadata?.["session"] as SessionPlan | undefined;
    const held = session?.exercises.some(
      (block) => block.exerciseId === request.exerciseId,
    );

    if (row.type !== "WORKOUT" || !session || !held) {
      throw new ScheduleRequestError(
        "This workout does not hold that exercise.",
      );
    }

    const swapped = swapSessionExercise(session, request.exerciseId);

    if (!swapped) {
      throw new ScheduleError(
        "SCHEDULE_NO_ALTERNATIVE",
        "No other exercise can replace this one.",
        409,
      );
    }

    const weight = await this.bodyRepository.findLatestMeasurement(userId);
    const now = this.now().toISOString();

    const updated = await this.repository.updateItem({
      ...this.toSaveInput(row),
      metadata: {
        ...(row.metadata ?? {}),
        session: swapped,
        caloriesBurned: sessionCalories(swapped, weight?.weightKg ?? null),
      },
      now,
    });

    return { item: this.toItem(updated), conflicts: [], suggestion: null };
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

    // The day has no activity yet, so there is no activity of the user to
    // keep: the day used to be read a second time to find none. The two
    // remaining reads are independent.
    const [preferenceRow, measuredRecovery, latestWeight, yesterday] =
      await Promise.all([
        this.repository.findPreferences(userId),
        this.recoveryState(userId, timeZone),
        this.bodyRepository.findLatestMeasurement(userId),
        this.repository.listItems(userId, this.addDays(date, -1)),
      ]);
    const preferences = this.toPreferences(preferenceRow);
    const signals = skipSignalsOf(yesterday);

    // A workout skipped yesterday because the user was tired or sore makes
    // today lighter, and a sore muscle group is left out of today's session.
    const recovery: ScheduleRecoveryState = signals.lighter
      ? "LOW"
      : measuredRecovery;

    const plan = await this.buildDayPlan(
      userId,
      date,
      preferences,
      recovery,
      [],
      {
        weightKg: latestWeight?.weightKg ?? null,
        avoidFamilies: signals.soreFamilies,
      },
    );

    const now = this.now().toISOString();
    const suggestions = await this.suggestMeals(userId, date, timeZone, plan);

    // The plan is stored without a note: planning a day never waits for a
    // model. The notes of today are written afterwards, in one request.
    await this.repository.saveItems(
      plan.map((item) => {
        const meal = suggestions.get(item.id);

        return {
          ...this.toSaveInputFromPlan(item),
          metadata: meal ? { ...(item.metadata ?? {}), ...meal } : item.metadata,
          userId,
          now,
        };
      }),
    );

    return this.repository.listItems(userId, date);
  }

  /**
   * The dishes of the meal slots of a day that are still to come.
   *
   * A past day gets none. Today gets the slots that start after now. A day
   * to come gets every slot.
   */
  private async suggestMeals(
    userId: string,
    date: string,
    timeZone: string,
    plan: SchedulePlanItem[],
  ): Promise<Map<string, MealMetadata>> {
    if (!this.meals) {
      return new Map();
    }

    const moment = this.now();
    const today = this.localDate(moment, timeZone);

    if (date < today) {
      return new Map();
    }

    const time = this.localTime(moment, timeZone);
    const upcoming = plan.filter(
      (item) =>
        item.type === "MEAL" &&
        item.status === "PLANNED" &&
        (date > today || item.startTime > time),
    );

    return this.meals.suggest(userId, date, timeZone, upcoming);
  }

  /**
   * Swap the dish of a meal activity.
   *
   * The dish comes from the curated library first, then from the dishes a
   * model already wrote for the slot; a model writes a new one only when both
   * ran out, and the dish is stored for every user.
   */
  async swapMeal(
    userId: string,
    itemId: string,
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

    if (row.type !== "MEAL" || !row.metadata?.["suggestion"] || !this.meals) {
      throw new ScheduleRequestError("This activity has no dish to swap.");
    }

    const next = await this.meals.swap(userId, row);

    if (!next) {
      throw new ScheduleError(
        "SCHEDULE_NO_ALTERNATIVE",
        "No other dish can replace this one.",
        409,
      );
    }

    const updated = await this.repository.updateItem({
      ...this.toSaveInput(row),
      metadata: { ...row.metadata, ...next },
      now: this.now().toISOString(),
    });

    return { item: this.toItem(updated), conflicts: [], suggestion: null };
  }

  /**
   * Write the notes of today when the day still needs them.
   *
   * The notes cost one request for the whole day, only for today and only
   * once: a day whose notes were attempted is never sent again, whether the
   * model answered or not. The plan of the engine never waits for them when
   * the Worker can finish them after the response.
   */
  private async writeTodayNotes(
    userId: string,
    date: string,
    timeZone: string,
    items: ScheduleItemRow[],
    defer: ((task: Promise<unknown>) => void) | undefined,
  ): Promise<ScheduleItemRow[]> {
    const pending = itemsNeedingNotes(items);
    const pendingMeals = mealsNeedingPick(items);

    if (!this.aiProvider || (pending.length === 0 && pendingMeals.length === 0)) {
      return items;
    }

    const task = this.explainDay(userId, timeZone, pending, pendingMeals);

    if (defer) {
      // A note is optional, so a failure after the response is dropped.
      defer(task.catch(() => undefined));
      return items;
    }

    await task;

    return this.repository.listItems(userId, date);
  }

  /**
   * Ask the model for the notes of the important activities of a day.
   *
   * One unit of the quota covers the whole day. It is given back when the
   * model writes nothing, because a failed call must never cost the user.
   */
  private async explainDay(
    userId: string,
    timeZone: string,
    pending: ScheduleItemRow[],
    pendingMeals: ScheduleItemRow[] = [],
  ): Promise<void> {
    if (!this.aiProvider) {
      return;
    }

    let reservation: Awaited<ReturnType<FeatureGuard["reserve"]>> | null = null;

    if (this.guard) {
      try {
        reservation = await this.guard.reserve(userId, "AI_SCHEDULE");
      } catch (error) {
        // A locked feature or an exhausted quota leaves the reason of the
        // engine in place instead of failing the day.
        if (error instanceof SubscriptionError) {
          return;
        }

        throw error;
      }
    }

    let notes: Record<string, string> = {};
    let picks: Record<string, string> = {};

    try {
      const [preferenceRow, recovery] = await Promise.all([
        this.repository.findPreferences(userId),
        this.recoveryState(userId, timeZone),
      ]);
      const preferences = this.toPreferences(preferenceRow);

      const content = await this.aiProvider.explainDay({
        date: (pending[0] ?? pendingMeals[0])!.date,
        meals: pendingMeals.map((row) => ({
          itemId: row.id,
          slot: mealSlotOf(row) ?? "MEAL",
          options: (row.metadata?.["shortlist"] as StoredMealSuggestion[]).map(
            (option) => ({
              mealId: option.mealId,
              name: option.name,
              calories: option.calories,
              protein: option.protein,
            }),
          ),
        })),
        recovery,
        workoutsPerWeek: preferences.workoutsPerWeek,
        preferredWorkoutTime: preferences.preferredWorkoutTime,
        items: pending.map((row) => ({
          id: row.id,
          type: row.type,
          startTime: row.startTime,
          durationMinutes: row.durationMinutes,
          reason: row.reason ?? "",
        })),
        locale: this.config.explanationLocale,
      }, userId);

      notes = content?.notes ?? {};
      picks = content?.meals ?? {};

      if (Object.keys(notes).length > 0 || Object.keys(picks).length > 0) {
        await reservation?.commit();
      } else {
        await reservation?.release();
      }
    } catch (error) {
      await reservation?.release();
      throw error;
    } finally {
      // The day is marked even when the model failed, so a failing model is
      // never called again on every refresh of the same day.
      const now = this.now().toISOString();

      for (const row of pending) {
        await this.repository.updateItem({
          ...this.toSaveInput(row),
          explanation: notes[row.id] ?? row.explanation,
          metadata: { ...(row.metadata ?? {}), [NOTE_ATTEMPT_KEY]: now },
          now,
        });
      }

      // The dish the model picked replaces the dish of the engine only when
      // the engine offered it; the slot is never asked again either way.
      for (const row of pendingMeals) {
        const shortlist = (row.metadata?.["shortlist"] ?? []) as StoredMealSuggestion[];
        const picked = shortlist.find((option) => option.mealId === picks[row.id]);
        const seen = (row.metadata?.["seenMealIds"] ?? []) as string[];

        await this.repository.updateItem({
          ...this.toSaveInput(row),
          metadata: {
            ...(row.metadata ?? {}),
            ...(picked
              ? {
                  suggestion: picked,
                  seenMealIds: seen.includes(picked.mealId) ? seen : [...seen, picked.mealId],
                  aiPicked: true,
                }
              : {}),
            [NOTE_ATTEMPT_KEY]: now,
          },
          now,
        });
      }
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
    body: { weightKg: number | null; avoidFamilies: MuscleFamily[] } = {
      weightKg: null,
      avoidFamilies: [],
    },
  ): Promise<SchedulePlanItem[]> {
    const distribution = distributeTrainingDays({
      from: date,
      preferences,
      workoutsPerWeek: this.workoutsPerWeek(preferences),
    });

    const programDay = await this.programDayOf(
      userId,
      distribution.trainingDays,
      weekdayOf(date),
      preferences,
      recovery,
    );

    const input: ScheduleDayInput = {
      userId,
      date,
      weekday: weekdayOf(date),
      preferences,
      trainingDays: distribution.trainingDays,
      recovery,
      existingItems: existing,
      weightKg: body.weightKg,
      avoidFamilies: body.avoidFamilies,
      programDay,
    };

    return buildDayPlan(input);
  }

  /**
   * The day of the program the workout of the day comes from.
   *
   * The engine selects the template that fits the goal, the experience and
   * the equipment of the user, and then adapts it to the duration and to
   * the recovery. The day of the template is picked by the position of the
   * day in the week of the user, so the same day of the week always trains
   * the same way.
   *
   * @returns The day of the program, or `null` when the day is not a
   * training day or when no template fits the user.
   */
  private async programDayOf(
    userId: string,
    trainingDays: number[],
    weekday: number,
    preferences: SchedulePreferences,
    recovery: ScheduleRecoveryState,
  ): Promise<ProgramDay | null> {
    if (!trainingDays.includes(weekday)) {
      return null;
    }

    if (!this.program) {
      return null;
    }

    const days = await this.program.days({
      userId,
      daysPerWeek: preferences.workoutsPerWeek,
      durationMinutes: preferences.workoutDurationMinutes,
      recovery,
    });

    if (days.length === 0) {
      return null;
    }

    // The day of the template follows the week of the user: the first
    // training day is the first day of the template, and the next training
    // day is the next day of the template.
    const trainingIndex = [...trainingDays]
      .sort((left, right) => left - right)
      .indexOf(weekday);

    return days[trainingIndex % days.length] ?? null;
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
   * The state comes from the **materialized health state**: the snapshot of
   * the last event is the conclusion of the engine, so the plan of the week
   * and the state the user sees never disagree.
   *
   * A user without a snapshot has no recovery state. The schedule reads
   * `"MODERATE"`, the same neutral value it uses today when there is no
   * session.
   */
  private async recoveryState(
    userId: string,
    timeZone: string,
  ): Promise<ScheduleRecoveryState> {
    const snapshot = await this.healthRepository?.findLatestSnapshot(userId);

    if (snapshot?.recovery) {
      return snapshot.recovery;
    }

    // Only the sessions of the local day count. A day never spans more than
    // 14 hours of offset from UTC, so the read starts 2 days back and the
    // local filter below stays exact. It used to read every session ever.
    const since = new Date(this.now().getTime() - 2 * 24 * 60 * 60 * 1000);
    const sessions = await this.coachRepository.listSessions(
      userId,
      since.toISOString(),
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
