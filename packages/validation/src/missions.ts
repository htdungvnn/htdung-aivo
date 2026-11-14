import { z } from "zod";

/**
 * The shared mission request validation.
 *
 * The missions are read with the timezone of the client, because a day of
 * the diary is a day of the user and not a day of the server.
 */

/**
 * A timezone of the client.
 *
 * The value is checked against `Intl`, so an unknown timezone never reaches
 * the domain: a day would then be bucketed in an unknown calendar.
 */
export const missionsTimeZoneSchema = z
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
 * The query of `GET /missions/today`.
 */
export const missionsQuerySchema = z.object({
  tz: missionsTimeZoneSchema.optional(),
});

/**
 * The query of `GET /missions/calendar`.
 *
 * The calendar shows one month at a time, and it always ends on the current
 * day of the user.
 */
export const missionsCalendarQuerySchema = z.object({
  /** The first month of the calendar, as `YYYY-MM`. */
  month: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "The month must be formatted as YYYY-MM.")
    .optional(),
  tz: missionsTimeZoneSchema.optional(),
});

export type MissionsQueryInput = z.infer<typeof missionsQuerySchema>;
export type MissionsCalendarQueryInput = z.infer<
  typeof missionsCalendarQuerySchema
>;
