import { z } from "zod";

/**
 * The shared dashboard request validation.
 *
 * The dashboard is read only: the client never sends a value, it only asks for
 * a period and for the timezone its calendar is in. The timezone matters,
 * because a day of the diary is a day of the user and not a day of the server.
 */

/**
 * The periods the dashboard accepts.
 *
 * The MVP offers four periods. The dashboard is the screen a user opens every
 * day, so it deliberately offers fewer periods than the analysis: a day, a
 * month, a quarter and a year.
 */
export const dashboardPeriodSchema = z.enum(["7d", "30d", "3m", "1y"]);

/**
 * The body metrics the dashboard can chart.
 *
 * The metric is a request, not a decision: the dashboard falls back to the
 * metric the data supports when the user asks for one it cannot show.
 */
export const dashboardBodyMetricSchema = z.enum(["weight", "bmi"]);

/** The default period of the dashboard. */
export const DEFAULT_DASHBOARD_PERIOD = "30d" as const;

/**
 * The query of `GET /dashboard`.
 *
 * The dashboard reads one period. It never accepts an explicit range: the
 * screen is a report of a named period, and the analysis is the place where a
 * user can pick an arbitrary range.
 */
export const dashboardQuerySchema = z.object({
  period: dashboardPeriodSchema.optional(),
  /**
   * The metric of the body the chart shows.
   *
   * The metric is optional: without it the dashboard shows the weight, and
   * with it the dashboard falls back to the weight when the data does not
   * support the metric the user asked for.
   */
  bodyMetric: dashboardBodyMetricSchema.optional(),
  tz: z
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
    }, "The timezone must be a known IANA timezone name.")
    .optional(),
});

export type DashboardPeriodInput = z.infer<typeof dashboardPeriodSchema>;
export type DashboardQueryInput = z.infer<typeof dashboardQuerySchema>;
