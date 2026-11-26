import { z } from "zod";

/**
 * The shared validation of the schedule.
 *
 * A day of the schedule is a day of the user, so the timezone travels with
 * the request and is never the timezone of the server.
 */

/**
 * A timezone of the client.
 *
 * The value is checked against `Intl`, so an unknown timezone never reaches
 * the domain: a day would then be bucketed in an unknown calendar.
 */
export const scheduleTimeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "The timezone must be a known IANA timezone name.");

/**
 * A time of the day, as `HH:mm`.
 *
 * The value is a local time of the user: the server never converts it, so
 * the user always sees the hour of their own wall clock.
 */
export const scheduleTimeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "The time must be formatted as HH:mm.");

/**
 * A day of the schedule, as `YYYY-MM-DD`.
 */
export const scheduleDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "The date must be formatted as YYYY-MM-DD.");

/**
 * A window of the day.
 *
 * The end is strictly greater than the start: an empty window is not a
 * window, and a window that ends before it starts is a mistake.
 */
export const scheduleWindowSchema = z
  .object({
    start: scheduleTimeSchema,
    end: scheduleTimeSchema,
  })
  .refine((window) => window.end > window.start, {
    message: "The end of a window must be after its start.",
    path: ["end"],
  });

/**
 * The availability of a user, one entry per day of the week.
 *
 * The week starts on a Monday, so the first entry is a Monday and the last
 * one is a Sunday.
 */
export const scheduleAvailabilitySchema = z
  .array(z.array(scheduleWindowSchema))
  .length(7, "The availability must cover the seven days of a week.");

/**
 * The meal times of a user.
 */
export const scheduleMealTimesSchema = z.object({
  breakfast: scheduleTimeSchema,
  lunch: scheduleTimeSchema,
  dinner: scheduleTimeSchema,
});

/**
 * The kind of an activity of the schedule.
 */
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

/**
 * The status of an activity of the schedule.
 */
export const scheduleItemStatusSchema = z.enum([
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
  "SKIPPED",
  "MISSED",
  "RESCHEDULED",
  "CANCELLED",
]);

/**
 * The priority of an activity of the schedule.
 */
export const schedulePrioritySchema = z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]);

/**
 * The query of `GET /schedule/today` and `GET /schedule/week`.
 */
export const scheduleQuerySchema = z.object({
  tz: scheduleTimeZoneSchema.optional(),
  /** The first day of the week, as `YYYY-MM-DD`. */
  from: scheduleDateSchema.optional(),
  /**
   * `true` when the Schedule screen asks for the day. Only that screen may
   * start the AI notes of the day, once a day; Home and the week never do.
   */
  explain: z.enum(["true", "false"]).optional(),
});

/**
 * The body of `PUT /schedule/preferences`.
 */
export const schedulePreferencesSchema = z.object({
  availability: scheduleAvailabilitySchema.optional(),
  preferredWorkoutTime: z
    .enum(["MORNING", "AFTERNOON", "EVENING", "NO_PREFERENCE"])
    .optional(),
  workoutDurationMinutes: z.number().int().min(10).max(240).optional(),
  workoutsPerWeek: z.number().int().min(0).max(7).optional(),
  preferredRestDay: z.number().int().min(0).max(6).nullable().optional(),
  wakeUpTime: scheduleTimeSchema.optional(),
  sleepTime: scheduleTimeSchema.optional(),
  mealTimes: scheduleMealTimesSchema.optional(),
  timezone: scheduleTimeZoneSchema.optional(),
});

/**
 * The body of `POST /schedule/items`.
 */
export const createScheduleItemSchema = z.object({
  date: scheduleDateSchema,
  type: scheduleItemTypeSchema,
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(600).optional(),
  startTime: scheduleTimeSchema,
  durationMinutes: z.number().int().min(1).max(480),
  priority: schedulePrioritySchema.optional(),
  relatedEntityId: z.string().trim().min(1).max(128).optional(),
  isLocked: z.boolean().optional(),
});

/**
 * The body of `PUT /schedule/items/:id`.
 */
export const updateScheduleItemSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(600).nullable().optional(),
  startTime: scheduleTimeSchema.optional(),
  durationMinutes: z.number().int().min(1).max(480).optional(),
  priority: schedulePrioritySchema.optional(),
  status: scheduleItemStatusSchema.optional(),
  isLocked: z.boolean().optional(),
});

/**
 * The body of `POST /schedule/items/:id/move`.
 */
export const moveScheduleItemSchema = z.object({
  date: scheduleDateSchema,
  startTime: scheduleTimeSchema,
});

/**
 * The body of `POST /schedule/items/:id/skip`.
 */
export const skipScheduleItemSchema = z.object({
  reason: z
    .enum(["BUSY", "TIRED", "SORE", "UNMOTIVATED", "OTHER"])
    .optional(),
});

/**
 * The body of `POST /schedule/items/:id/swap-exercise`.
 */
export const swapScheduleExerciseSchema = z.object({
  exerciseId: z.enum([
    "SQUAT",
    "PUSH_UP",
    "BICEP_CURL",
    "LUNGE",
    "SHOULDER_PRESS",
    "PLANK",
    "GLUTE_BRIDGE",
    "HIP_HINGE",
    "CALF_RAISE",
    "WALL_SIT",
    "SIT_UP",
    "SUPERMAN",
    "KNEE_PUSH_UP",
    "LATERAL_RAISE",
    "TRICEP_DIP",
    "INVERTED_ROW",
    "SINGLE_LEG_GLUTE_BRIDGE",
    "FARMER_CARRY",
    "TORSO_TWIST",
    "JUMPING_JACK",
    "HIGH_KNEES",
    "PLANK_SHOULDER_TAP",
  ]),
});

/**
 * The body of `POST /schedule/conflicts/resolve`.
 *
 * The request names the day to fix. The engine decides what moves: the
 * client never sends a time of its own.
 */
export const resolveScheduleConflictsSchema = z.object({
  date: scheduleDateSchema,
  tz: scheduleTimeZoneSchema.optional(),
});

export type SwapScheduleExerciseInput = z.infer<typeof swapScheduleExerciseSchema>;
export type ResolveScheduleConflictsInput = z.infer<
  typeof resolveScheduleConflictsSchema
>;
export type ScheduleQueryInput = z.infer<typeof scheduleQuerySchema>;
export type SchedulePreferencesInput = z.infer<typeof schedulePreferencesSchema>;
export type CreateScheduleItemInput = z.infer<typeof createScheduleItemSchema>;
export type UpdateScheduleItemInput = z.infer<typeof updateScheduleItemSchema>;
export type MoveScheduleItemInput = z.infer<typeof moveScheduleItemSchema>;
export type SkipScheduleItemInput = z.infer<typeof skipScheduleItemSchema>;
