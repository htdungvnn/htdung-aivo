/**
 * Shared schedule contracts for AIVO.
 *
 * The schedule is the orchestration layer of AIVO: it decides what the user
 * does, when they do it and why. The API owns the authoritative schedule and
 * every number it carries; the clients only render what the API returns and
 * never place an activity themselves.
 *
 * A missing value is always `null`. A value that was never measured must
 * never be reported as `0`, because a zero reads as a measurement.
 */

/** The kind of activity a schedule item carries. */
export type ScheduleItemType =
  | "WORKOUT"
  | "MEAL"
  | "HYDRATION"
  | "SLEEP"
  | "RECOVERY"
  | "WALK"
  | "MISSION"
  | "COACH"
  | "HABIT"
  | "OTHER";

/** The lifecycle of a schedule item. */
export type ScheduleItemStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "SKIPPED"
  | "MISSED"
  | "RESCHEDULED"
  | "CANCELLED";

/** Where a schedule item comes from. */
export type ScheduleItemSource =
  | "AI"
  | "USER"
  | "SYSTEM"
  | "EXTERNAL_CALENDAR";

/** How important a schedule item is. */
export type SchedulePriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";

/**
 * Why an activity sits where it sits.
 *
 * The reason is a code and never a sentence: the client turns it into a
 * sentence in the language of the visitor, so the copy of a reason exists in
 * exactly one place.
 */
export type ScheduleReason =
  | "PREFERRED_WINDOW"
  | "AVAILABILITY"
  | "GOAL_TARGET"
  | "PLAN_TARGET"
  | "RECOVERY_DAY"
  | "RECOVERY_ADJUSTED"
  | "POST_WORKOUT"
  | "MOVEMENT"
  | "USER_REQUEST";

/** A window of the day, as two local times of `HH:mm`. */
export type TimeWindow = {
  /** The start of the window, as `HH:mm`. */
  start: string;
  /** The end of the window, as `HH:mm`. */
  end: string;
};

/** The availability of a user, one entry per day of the week. */
export type ScheduleAvailability = TimeWindow[][];

/** The meal times of a user. */
export type ScheduleMealTimes = {
  breakfast: string;
  lunch: string;
  dinner: string;
};

/** The preferences of the schedule of a user. */
export type SchedulePreferences = {
  /** The windows the user is free, one entry per day of the week. */
  availability: ScheduleAvailability;
  /** When the user prefers to train. */
  preferredWorkoutTime: "MORNING" | "AFTERNOON" | "EVENING" | "NO_PREFERENCE";
  /** The length of a session of the user, in minutes. */
  workoutDurationMinutes: number;
  /** The number of sessions the user trains per week. */
  workoutsPerWeek: number;
  /** The day of the week the user rests on, from 0 (Monday) to 6 (Sunday). */
  preferredRestDay: number | null;
  /** The moment the user gets up, as `HH:mm`. */
  wakeUpTime: string;
  /** The moment the user goes to bed, as `HH:mm`. */
  sleepTime: string;
  /** The meal times of the user. */
  mealTimes: ScheduleMealTimes;
  /** The timezone the availability and the times are expressed in. */
  timezone: string;
};

/** One activity of a day. */
export type ScheduleItem = {
  id: string;
  userId: string;
  /** The local day of the item, as `YYYY-MM-DD`. */
  date: string;
  type: ScheduleItemType;
  /**
   * The key of the copy of the title.
   *
   * A generated item carries the key of its title, so the client localizes
   * it. A title the user typed carries no key.
   */
  titleKey: string | null;
  title: string;
  description: string | null;
  /** The start of the activity, as `HH:mm`. */
  startTime: string;
  /** The end of the activity, as `HH:mm`. */
  endTime: string;
  /** The length of the activity, in minutes. */
  durationMinutes: number;
  priority: SchedulePriority;
  status: ScheduleItemStatus;
  source: ScheduleItemSource;
  /** The identifier of the activity this item opens. */
  relatedEntityId: string | null;
  /** True when the user pinned the item: it never moves on its own. */
  isLocked: boolean;
  /** Why the activity sits where it sits. */
  reason: ScheduleReason | null;
  /**
   * The wording of the explanation of the place of the activity.
   *
   * The wording is optional: the deterministic reason always stays in place
   * and the client renders it when there is no wording.
   */
  explanation: string | null;
  /** The extra data of the activity. */
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

/** The summary of a day of the schedule. */
export type ScheduleDaySummary = {
  /** The number of activities of the day. */
  totalItems: number;
  /** The number of activities that are done. */
  completedItems: number;
  /** The number of activities that were missed. */
  missedItems: number;
  /**
   * The number of activities still to do: planned or under way. A skipped,
   * a missed or a cancelled activity is never left to do.
   */
  remainingItems: number;
  /** The number of minutes of training of the day. */
  workoutMinutes: number;
  /**
   * The calories the activities still to do or done burn, in kcal,
   * estimated by the engine (MET × weight × time). `null` when no activity
   * knows its calories, for example without a weight.
   */
  caloriesBurned: number | null;
};

/** The summary of a week of the schedule, counted by the engine. */
export type ScheduleWeekSummary = ScheduleDaySummary & {
  /** The number of workouts of the week. */
  workoutItems: number;
  /** The number of recovery activities of the week. */
  recoveryItems: number;
};

/** One day of the schedule. */
export type ScheduleDay = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  /** The day of the week, from 0 (Monday) to 6 (Sunday). */
  weekday: number;
  items: ScheduleItem[];
  summary: ScheduleDaySummary;
};

/** A conflict between two activities of the same day. */
export type ScheduleConflict = {
  /** The identifier of the first activity. */
  firstItemId: string;
  /** The identifier of the second activity. */
  secondItemId: string;
  /** The start of the overlap, as `HH:mm`. */
  startTime: string;
  /** The end of the overlap, as `HH:mm`. */
  endTime: string;
};

/**
 * The suggestion of the engine when an activity cannot stay where it is.
 *
 * The suggestion is deterministic: it is the next free window of the day
 * that fits the length of the activity.
 */
export type ScheduleSuggestion = {
  /** The start of the suggested window, as `HH:mm`. */
  startTime: string;
  /** The end of the suggested window, as `HH:mm`. */
  endTime: string;
};

/** The response of `GET /schedule/week`. */
export type ScheduleWeekResponse = {
  /** The first day of the week, as `YYYY-MM-DD`. */
  from: string;
  /** The last day of the week, as `YYYY-MM-DD`. */
  to: string;
  /** The timezone the times are expressed in. */
  timezone: string;
  days: ScheduleDay[];
  /**
   * The totals of the week. The clients show them as they are and never
   * count the days themselves.
   */
  summary: ScheduleWeekSummary;
  /** The conflicts the day carries, when the client asked for them. */
  conflicts: ScheduleConflict[];
  updatedAt: string;
};

/**
 * The energy of a day, computed by the engine.
 *
 * What is left to eat is the target minus what was eaten. The calories the
 * activities burn are shown next to it; they are not added to it, because
 * the target already counts the activity level of the user.
 */
export type ScheduleEnergyBalance = {
  /** The calorie target of the plan, in kcal. `null` without a plan. */
  targetCalories: number | null;
  /** The calories of the meals logged today, in kcal. */
  consumedCalories: number;
  /** The calories the activities burn, in kcal. `null` without a weight. */
  burnedCalories: number | null;
  /** What is left to eat today, in kcal, never below zero. */
  remainingCalories: number | null;
};

/** The response of `GET /schedule/today`. */
export type ScheduleDayResponse = {
  date: string;
  weekday: number;
  timezone: string;
  items: ScheduleItem[];
  summary: ScheduleDaySummary;
  conflicts: ScheduleConflict[];
  /** The energy of the day. Absent from a server that does not compute it. */
  energy?: ScheduleEnergyBalance | null;
  updatedAt: string;
};

/** The response of `GET /schedule/preferences`. */
export type SchedulePreferencesResponse = {
  preferences: SchedulePreferences;
};

/** The request of `PUT /schedule/preferences`. */
export type SchedulePreferencesRequest = {
  availability?: ScheduleAvailability;
  preferredWorkoutTime?: SchedulePreferences["preferredWorkoutTime"];
  workoutDurationMinutes?: number;
  workoutsPerWeek?: number;
  preferredRestDay?: number | null;
  wakeUpTime?: string;
  sleepTime?: string;
  mealTimes?: ScheduleMealTimes;
  timezone?: string;
};

/** The request of `POST /schedule/items`. */
export type CreateScheduleItemRequest = {
  /** The local day of the activity, as `YYYY-MM-DD`. */
  date: string;
  type: ScheduleItemType;
  title: string;
  description?: string;
  /** The start of the activity, as `HH:mm`. */
  startTime: string;
  /** The length of the activity, in minutes. */
  durationMinutes: number;
  priority?: SchedulePriority;
  relatedEntityId?: string;
  /** True when the user pins the activity. */
  isLocked?: boolean;
};

/** The request of `PUT /schedule/items/:id`. */
export type UpdateScheduleItemRequest = {
  title?: string;
  description?: string | null;
  startTime?: string;
  durationMinutes?: number;
  priority?: SchedulePriority;
  status?: ScheduleItemStatus;
  isLocked?: boolean;
};

/** The request of `POST /schedule/items/:id/move`. */
export type MoveScheduleItemRequest = {
  /** The local day of the activity, as `YYYY-MM-DD`. */
  date: string;
  /** The start of the activity, as `HH:mm`. */
  startTime: string;
};

/** The request of `POST /schedule/items/:id/skip`. */
export type SkipScheduleItemRequest = {
  /** Why the user skipped the activity. */
  reason?: "BUSY" | "TIRED" | "SORE" | "UNMOTIVATED" | "OTHER";
};

/**
 * The request of `POST /schedule/conflicts/resolve`.
 *
 * The request names the day to fix. The engine decides what moves: the
 * client never sends a time of its own, so the day can never be moved into
 * a moment the user is not free.
 */
export type ResolveScheduleConflictsRequest = {
  /** The local day to fix, as `YYYY-MM-DD`. */
  date: string;
  /** The timezone the day lives in. */
  timeZone?: string;
};

/**
 * The response of `POST /schedule/conflicts/resolve`.
 *
 * The answer carries the day as it stands after the resolution, so the
 * client never has to guess what the engine did.
 */
export type ResolveScheduleConflictsResponse = {
  /** The day after the resolution. */
  day: ScheduleDayResponse;
  /** The number of activities the engine moved. */
  movedItems: number;
  /**
   * The conflicts the engine could not clear.
   *
   * A conflict stays when the activity is locked or when no window of the
   * user is long enough and free. The client shows them, so the user is
   * never told everything is fixed when it is not.
   */
  remainingConflicts: ScheduleConflict[];
};

/**
 * Stable, public schedule error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `SCHEDULE_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type ScheduleErrorCode =
  | "INVALID_REQUEST"
  | "SCHEDULE_ITEM_NOT_FOUND"
  | "SCHEDULE_CONFLICT"
  | "SCHEDULE_LOCKED"
  | "SCHEDULE_ITEM_ALREADY_COMPLETED"
  | "SCHEDULE_NO_ALTERNATIVE"
  | "SCHEDULE_INTERNAL_ERROR";
