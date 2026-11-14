import { z } from "zod";

/**
 * The shared analysis request validation.
 *
 * The analysis is read only: the client never sends a value, it only asks for
 * a period and for the timezone its calendar is in. The timezone matters,
 * because a day of the diary is a day of the user and not a day of the server.
 */

/** The periods the analysis accepts. */
export const analysisPeriodSchema = z.enum([
  "7d",
  "30d",
  "3m",
  "6m",
  "1y",
  "all",
]);

/**
 * The longest range an explicit range may cover, in days.
 *
 * The bound keeps a single request from scanning the whole history of a user
 * who has been training for years.
 */
export const MAX_ANALYSIS_RANGE_DAYS = 366;

/** The default period of the analysis. */
export const DEFAULT_ANALYSIS_PERIOD = "30d" as const;

/** A local date, as `YYYY-MM-DD`. */
const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.");

/**
 * The timezone of the client.
 *
 * The value is an IANA timezone name, for example `Asia/Ho_Chi_Minh`. The
 * server uses it to bucket the measurements into the days of the user.
 */
export const analysisTimezoneSchema = z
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
 * The query of every analysis endpoint.
 *
 * The period and the explicit range are mutually exclusive: a request either
 * asks for a named period or for a range, never for both.
 */
export const analysisQuerySchema = z
  .object({
    period: analysisPeriodSchema.optional(),
    from: localDateSchema.optional(),
    to: localDateSchema.optional(),
    tz: analysisTimezoneSchema.optional(),
  })
  .superRefine((query, context) => {
    // A request either asks for a named period or for an explicit range,
    // never for both: the two would disagree about the length of the period.
    if (query.period && (query.from || query.to)) {
      context.addIssue({
        code: "custom",
        path: ["period"],
        message:
          "A request asks for either a named period or an explicit range, never for both.",
      });
      return;
    }

    if (query.from && query.to) {
      const from = Date.parse(`${query.from}T00:00:00Z`);
      const to = Date.parse(`${query.to}T00:00:00Z`);

      if (Number.isNaN(from) || Number.isNaN(to)) {
        context.addIssue({
          code: "custom",
          path: ["from"],
          message: "The range is not a valid date range.",
        });
        return;
      }

      if (from > to) {
        context.addIssue({
          code: "custom",
          path: ["from"],
          message: "The start of the range must not be after its end.",
        });
        return;
      }

      const days = Math.round((to - from) / 86_400_000) + 1;

      if (days > MAX_ANALYSIS_RANGE_DAYS) {
        context.addIssue({
          code: "custom",
          path: ["from"],
          message: `The range must not cover more than ${MAX_ANALYSIS_RANGE_DAYS} days.`,
        });
      }
    }

    if ((query.from && !query.to) || (!query.from && query.to)) {
      context.addIssue({
        code: "custom",
        path: ["from"],
        message: "An explicit range needs both a start and an end.",
      });
    }
  });

/** The weight the user measured, in kilograms. */
export const bodyWeightSchema = z
  .number()
  .min(20, "The weight is below the plausible range of a human body.")
  .max(400, "The weight is above the plausible range of a human body.");

/** The body of `POST /body/measurements`. */
export const bodyMeasurementInputSchema = z.object({
  /** The weight, in kilograms. */
  weightKg: bodyWeightSchema,
  /**
   * The moment of the measurement.
   *
   * The client sends the moment with an offset, so the server can place the
   * measurement in the right day of the timezone of the user.
   */
  measuredAt: z.string().datetime({ offset: true }),
  /** The share of the body that is fat, when the user knows it. */
  bodyFatPercent: z
    .number()
    .min(1)
    .max(70)
    .optional(),
  /** The measurements of the waist, in centimeters. */
  waistCm: z.number().min(30).max(300).optional(),
});

/** The query of `GET /body/measurements`. */
export const bodyMeasurementQuerySchema = z
  .object({
    from: localDateSchema.optional(),
    to: localDateSchema.optional(),
    limit: z.coerce.number().int().min(1).max(500).optional(),
  })
  .superRefine((query, context) => {
    // An explicit range needs both of its ends: a range without a start or
    // without an end would silently read the whole history.
    if ((query.from && !query.to) || (!query.from && query.to)) {
      context.addIssue({
        code: "custom",
        path: ["from"],
        message: "An explicit range needs both a start and an end.",
      });
    }

    if (query.from && query.to && query.from > query.to) {
      context.addIssue({
        code: "custom",
        path: ["from"],
        message: "The start of the range must not be after its end.",
      });
    }
  });

export type AnalysisPeriodInput = z.infer<typeof analysisPeriodSchema>;
export type AnalysisQueryInput = z.infer<typeof analysisQuerySchema>;
export type BodyMeasurementInput = z.infer<typeof bodyMeasurementInputSchema>;
export type BodyMeasurementQueryInput = z.infer<
  typeof bodyMeasurementQuerySchema
>;
