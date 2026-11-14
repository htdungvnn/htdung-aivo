import { z } from "zod";

/**
 * The shared validation of the weekly report.
 *
 * A week of the user is a week of their own calendar, so the timezone
 * travels with the request and is never the timezone of the server.
 */

/**
 * A timezone of the client.
 *
 * The value is checked against `Intl`, so an unknown timezone never reaches
 * the domain: a week would then be bucketed in an unknown calendar.
 */
export const weeklyReportTimeZoneSchema = z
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
 * The query of `GET /reports`.
 */
export const weeklyReportQuerySchema = z.object({
  tz: weeklyReportTimeZoneSchema.optional(),
  /** The number of reports the history returns at most. */
  limit: z.coerce.number().int().min(1).max(52).optional(),
});

/**
 * The body of `PUT /reports/preferences`.
 *
 * The delivery day is a number from 0 (Sunday) to 6 (Saturday) and the
 * delivery hour is a number from 0 to 23: both are local times, so the
 * server never converts them.
 */
export const weeklyReportPreferencesSchema = z.object({
  enabled: z.boolean(),
  deliveryDay: z.number().int().min(0).max(6),
  deliveryHour: z.number().int().min(0).max(23),
  timezone: weeklyReportTimeZoneSchema,
  detailLevel: z.enum(["FULL", "SUMMARY", "MINIMAL"]),
  emailEnabled: z.boolean(),
});

export type WeeklyReportQueryInput = z.infer<typeof weeklyReportQuerySchema>;
export type WeeklyReportPreferencesInput = z.infer<
  typeof weeklyReportPreferencesSchema
>;
