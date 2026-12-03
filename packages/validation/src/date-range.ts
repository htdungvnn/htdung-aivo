import { z } from "zod";

/**
 * The shared validation of a local date range.
 *
 * Every endpoint that reads a history of the user takes an explicit range,
 * and the rules of that range are the same everywhere: a range needs both of
 * its ends, the start is not after the end, and the range does not cover more
 * days than the endpoint allows.
 *
 * The rules live here so that a new endpoint does not write them again, and
 * so that the two ends are always checked the same way.
 */

/** A local date, as `YYYY-MM-DD`. */
export const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.")
  .refine((value) => {
    // The regex only checks the shape, so `2026-99-99` would pass it and
    // collapse to the epoch downstream. The round-trip through a real date
    // refuses every day that does not exist on the calendar.
    const parsed = Date.parse(`${value}T00:00:00Z`);

    return (
      !Number.isNaN(parsed) &&
      new Date(parsed).toISOString().slice(0, 10) === value
    );
  }, "The date must be a real calendar day.");

/** The number of milliseconds of a day. */
const DAY_MS = 86_400_000;

/**
 * The days a range covers, both ends included.
 *
 * The count is inclusive: a range from the 1st to the 1st covers one day,
 * not zero.
 */
export function rangeDays(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return Number.NaN;
  }

  return Math.round((end - start) / DAY_MS) + 1;
}

/**
 * Check that a range has both of its ends.
 *
 * A range without a start or without an end would silently read the whole
 * history of the user, so it is refused.
 */
export function requireBothRangeEnds(
  query: { from?: string; to?: string },
  context: z.RefinementCtx,
): boolean {
  if ((query.from && !query.to) || (!query.from && query.to)) {
    context.addIssue({
      code: "custom",
      path: ["from"],
      message: "An explicit range needs both a start and an end.",
    });
    return false;
  }

  return true;
}

/**
 * Check that the start of a range is not after its end.
 */
export function requireOrderedRange(
  query: { from?: string; to?: string },
  context: z.RefinementCtx,
): boolean {
  if (!query.from || !query.to) {
    return true;
  }

  const start = Date.parse(`${query.from}T00:00:00Z`);
  const end = Date.parse(`${query.to}T00:00:00Z`);

  if (Number.isNaN(start) || Number.isNaN(end)) {
    context.addIssue({
      code: "custom",
      path: ["from"],
      message: "The range is not a valid date range.",
    });
    return false;
  }

  if (start > end) {
    context.addIssue({
      code: "custom",
      path: ["from"],
      message: "The start of the range must not be after its end.",
    });
    return false;
  }

  return true;
}

/**
 * Check that a range does not cover more days than the endpoint allows.
 *
 * The bound keeps a single request from scanning the whole history of a user
 * who has been training for years.
 */
export function requireBoundedRange(
  query: { from?: string; to?: string },
  context: z.RefinementCtx,
  maxDays: number,
): boolean {
  if (!query.from || !query.to) {
    return true;
  }

  const days = rangeDays(query.from, query.to);

  if (Number.isNaN(days)) {
    return true;
  }

  if (days > maxDays) {
    context.addIssue({
      code: "custom",
      path: ["from"],
      message: `The range must not cover more than ${maxDays} days.`,
    });
    return false;
  }

  return true;
}
