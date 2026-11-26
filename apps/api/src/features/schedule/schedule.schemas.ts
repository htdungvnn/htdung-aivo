import { z } from "zod";

import {
  createScheduleItemSchema,
  moveScheduleItemSchema,
  resolveScheduleConflictsSchema,
  schedulePreferencesSchema,
  skipScheduleItemSchema,
  swapScheduleExerciseSchema,
  updateScheduleItemSchema,
} from "@aivo/validation";

import type {
  ScheduleConflict,
  ScheduleDay,
  ScheduleDayResponse,
  ScheduleDaySummary,
  ScheduleItem,
  SchedulePreferences,
  SchedulePreferencesResponse,
  ScheduleSuggestion,
  ScheduleWeekResponse,
  ScheduleWeekSummary,
  ResolveScheduleConflictsResponse,
} from "@aivo/types";

/**
 * The schemas of the responses of the schedule.
 *
 * The API documents its responses with these schemas, and the clients can
 * use the same schemas to read an answer. A schema is declared against its
 * shared type, so a shape that drifts from the type is a compile error
 * rather than a wrong document.
 */

/** The kind of an activity of the schedule. */
export const scheduleItemTypeSchema = z.enum([
  "WORKOUT",
  "MEAL",
  "HYDRATION",
  "SLEEP",
  "RECOVERY",
  "WALK",
  "MISSION",
  "COACH",
  "HABIT",
  "OTHER",
]);

/** The status of an activity of the schedule. */
export const scheduleItemStatusSchema = z.enum([
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
  "SKIPPED",
  "MISSED",
  "RESCHEDULED",
  "CANCELLED",
]);

/** The priority of an activity of the schedule. */
export const schedulePrioritySchema = z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]);

/** The schema of an activity of the schedule. */
export const scheduleItemSchema: z.ZodType<ScheduleItem> = z.object({
  id: z.string(),
  userId: z.string(),
  date: z.string(),
  type: scheduleItemTypeSchema,
  titleKey: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  startTime: z.string(),
  endTime: z.string(),
  durationMinutes: z.number(),
  priority: schedulePrioritySchema,
  status: scheduleItemStatusSchema,
  source: z.enum(["AI", "USER", "SYSTEM", "EXTERNAL_CALENDAR"]),
  relatedEntityId: z.string().nullable(),
  isLocked: z.boolean(),
  reason: z
    .enum([
      "PREFERRED_WINDOW",
      "AVAILABILITY",
      "GOAL_TARGET",
      "PLAN_TARGET",
      "RECOVERY_DAY",
      "RECOVERY_ADJUSTED",
      "POST_WORKOUT",
      "MOVEMENT",
      "USER_REQUEST",
    ])
    .nullable(),
  /** The wording of the model, when it rewrote the explanation. */
  explanation: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** The schema of the summary of a day. */
export const scheduleDaySummarySchema: z.ZodType<ScheduleDaySummary> =
  z.object({
    totalItems: z.number(),
    completedItems: z.number(),
    missedItems: z.number(),
    remainingItems: z.number(),
    workoutMinutes: z.number(),
    caloriesBurned: z.number().nullable(),
  });

/** The schema of the summary of a week. */
export const scheduleWeekSummarySchema: z.ZodType<ScheduleWeekSummary> =
  z.object({
    workoutItems: z.number(),
    recoveryItems: z.number(),
    totalItems: z.number(),
    completedItems: z.number(),
    missedItems: z.number(),
    remainingItems: z.number(),
    workoutMinutes: z.number(),
    caloriesBurned: z.number().nullable(),
  });

/** The schema of a day of the schedule. */
export const scheduleDaySchema: z.ZodType<ScheduleDay> = z.object({
  date: z.string(),
  weekday: z.number(),
  items: z.array(scheduleItemSchema),
  summary: scheduleDaySummarySchema,
});

/** The schema of a conflict of the schedule. */
export const scheduleConflictSchema: z.ZodType<ScheduleConflict> = z.object({
  firstItemId: z.string(),
  secondItemId: z.string(),
  startTime: z.string(),
  endTime: z.string(),
});

/** The schema of a suggestion of the engine. */
export const scheduleSuggestionSchema: z.ZodType<ScheduleSuggestion> = z.object({
  startTime: z.string(),
  endTime: z.string(),
});

/** The schema of a window of the day. */
export const scheduleWindowSchema = z.object({
  start: z.string(),
  end: z.string(),
});

/** The schema of the preferences of the schedule. */
export const schedulePreferencesDetailSchema: z.ZodType<SchedulePreferences> =
  z.object({
  availability: z.array(z.array(scheduleWindowSchema)),
  preferredWorkoutTime: z.enum([
    "MORNING",
    "AFTERNOON",
    "EVENING",
    "NO_PREFERENCE",
  ]),
  workoutDurationMinutes: z.number(),
  workoutsPerWeek: z.number(),
  preferredRestDay: z.number().nullable(),
  wakeUpTime: z.string(),
  sleepTime: z.string(),
  mealTimes: z.object({
    breakfast: z.string(),
    lunch: z.string(),
    dinner: z.string(),
  }),
  timezone: z.string(),
});

/** The response of `GET /schedule/today`. */
export const scheduleDayResponseSchema: z.ZodType<ScheduleDayResponse> = z.object({
  date: z.string(),
  weekday: z.number(),
  timezone: z.string(),
  items: z.array(scheduleItemSchema),
  summary: scheduleDaySummarySchema,
  conflicts: z.array(scheduleConflictSchema),
  energy: z
    .object({
      targetCalories: z.number().nullable(),
      consumedCalories: z.number(),
      burnedCalories: z.number().nullable(),
      remainingCalories: z.number().nullable(),
    })
    .nullable()
    .optional(),
  updatedAt: z.string(),
});

/** The response of `GET /schedule/week`. */
export const scheduleWeekResponseSchema: z.ZodType<ScheduleWeekResponse> =
  z.object({
    from: z.string(),
    to: z.string(),
    timezone: z.string(),
    days: z.array(scheduleDaySchema),
    summary: scheduleWeekSummarySchema,
    conflicts: z.array(scheduleConflictSchema),
    updatedAt: z.string(),
  });

/** The response of `GET /schedule/preferences`. */
export const schedulePreferencesResponseSchema: z.ZodType<SchedulePreferencesResponse> =
  z.object({
    preferences: schedulePreferencesDetailSchema,
  });

/**
 * The response of `POST /schedule/conflicts/resolve`.
 *
 * The answer carries the day as it stands after the resolution and the
 * conflicts the engine could not clear, so the client never has to guess
 * what the engine did.
 */
export const resolveScheduleConflictsResponseSchema: z.ZodType<ResolveScheduleConflictsResponse> =
  z.object({
    day: scheduleDayResponseSchema,
    movedItems: z.number(),
    remainingConflicts: z.array(scheduleConflictSchema),
  });

/** The response of `POST /schedule/items`. */
export const scheduleItemResponseSchema = z.object({
  item: scheduleItemSchema,
  conflicts: z.array(scheduleConflictSchema),
  suggestion: scheduleSuggestionSchema.nullable(),
});

/** The response of `PUT /schedule/items/:id`. */
export const updatedScheduleItemResponseSchema = z.object({
  item: scheduleItemSchema,
  conflicts: z.array(scheduleConflictSchema),
});

/**
 * The body of `PUT /schedule/preferences`.
 *
 * The body is the schema of the validation, so the document describes the
 * request the routes actually accept.
 */
export const schedulePreferencesBodySchema = schedulePreferencesSchema;

/** The body of `POST /schedule/items`. */
export const createScheduleItemBodySchema = createScheduleItemSchema;

/** The body of `PUT /schedule/items/:id`. */
export const updateScheduleItemBodySchema = updateScheduleItemSchema;

/** The body of `POST /schedule/items/:id/move`. */
export const moveScheduleItemBodySchema = moveScheduleItemSchema;

/** The body of `POST /schedule/items/:id/skip`. */
export const skipScheduleItemBodySchema = skipScheduleItemSchema;

/** The body of `POST /schedule/items/:id/swap-exercise`. */
export const swapScheduleExerciseBodySchema = swapScheduleExerciseSchema;

/** The body of `POST /schedule/conflicts/resolve`. */
export const resolveScheduleConflictsBodySchema = resolveScheduleConflictsSchema;
