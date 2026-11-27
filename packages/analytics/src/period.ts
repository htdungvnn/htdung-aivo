/**
 * The period and the timezone of an analysis.
 *
 * Every aggregation of AIVO is a day of the user and not a day of the server:
 * a meal logged at eight in the evening in Ho Chi Minh belongs to the day the
 * user lived, not to the day the server happened to be in.
 *
 * The functions here are pure: they take a moment and a timezone and return
 * the days of a period. Nothing in this module reads a clock.
 */

import type { AnalysisPeriod } from "@aivo/types";

/** A day of a period, as `YYYY-MM-DD`. */
export type DateKey = string;

/** The range of days an analysis covers. */
export type DateRange = {
  /** The first day of the range, as `YYYY-MM-DD`. */
  from: DateKey;
  /** The last day of the range, as `YYYY-MM-DD`. */
  to: DateKey;
};

/** The number of days of every named period. */
const PERIOD_DAYS: Record<Exclude<AnalysisPeriod, "all">, number> = {
  "7d": 7,
  "30d": 30,
  "3m": 90,
  "6m": 180,
  "1y": 365,
};

/** The milliseconds of a day. */
const DAY_MS = 86_400_000;

/**
 * The local date of a moment in a timezone.
 *
 * The function uses `Intl` with the `en-CA` locale, which formats a date as
 * `YYYY-MM-DD`, and reads the parts of the result. It is the only reliable
 * way to place a moment in the calendar of a timezone without a date library.
 */
export function toLocalDateKey(moment: Date, timeZone: string): DateKey {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return formatter.format(moment);
}

/**
 * The local time of a moment in a timezone.
 *
 * The value is used to sort the measurements of a day: the latest measurement
 * of a day is the one the user made last.
 */
export function toLocalTimestamp(moment: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(moment);
  const read = (type: string): number => {
    const part = parts.find((candidate) => candidate.type === type);
    return part ? Number(part.value) : 0;
  };

  return (
    read("year") * 31_536_000_000 +
    read("month") * 2_592_000_000 +
    read("day") * 86_400_000 +
    read("hour") * 3_600_000 +
    read("minute") * 60_000 +
    read("second") * 1_000
  );
}

/**
 * The day of a date key, in UTC.
 *
 * The date keys are calendar dates without a time, so they are parsed as UTC
 * to keep the arithmetic of the days exact.
 */
export function dateKeyToUtc(dateKey: DateKey): number {
  const parsed = Date.parse(`${dateKey}T00:00:00Z`);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * The date key of a day offset, in UTC.
 */
export function addDays(dateKey: DateKey, days: number): DateKey {
  return new Date(dateKeyToUtc(dateKey) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * The number of days between two date keys, both included.
 */
export function countDays(from: DateKey, to: DateKey): number {
  return Math.round((dateKeyToUtc(to) - dateKeyToUtc(from)) / DAY_MS) + 1;
}

/**
 * Every day of a range, in order.
 */
export function enumerateDays(from: DateKey, to: DateKey): DateKey[] {
  const days: DateKey[] = [];

  for (let day = from; day <= to; day = addDays(day, 1)) {
    days.push(day);
  }

  return days;
}

/**
 * The range of a named period, ending on the day of the moment.
 *
 * The period is inclusive: the period of seven days covers the day of the
 * moment and the six days before it.
 */
export function resolvePeriod(
  period: AnalysisPeriod,
  now: Date,
  timeZone: string,
): DateRange {
  const to = toLocalDateKey(now, timeZone);

  if (period === "all") {
    // The whole history has no start. The caller resolves the start from the
    // oldest measurement it has; the range below is therefore empty.
    return { from: to, to };
  }

  const days = PERIOD_DAYS[period];

  return { from: addDays(to, -(days - 1)), to };
}

/**
 * The range of the period before a range.
 *
 * The comparison always covers the same number of days, so two periods are
 * always equivalent.
 */
export function previousRange(range: DateRange): DateRange {
  const days = countDays(range.from, range.to);

  return {
    from: addDays(range.from, -days),
    to: addDays(range.from, -1),
  };
}

/**
 * The range of a period, starting on the first day of the data.
 *
 * It is used by the `all` period, which has no fixed length.
 */
export function rangeFromStart(
  range: DateRange,
  firstDate: DateKey,
): DateRange {
  if (firstDate < range.from) {
    return { from: firstDate, to: range.to };
  }

  return range;
}

/**
 * The week a day belongs to, as the date key of its Monday.
 *
 * The weeks of the frequency chart start on a Monday, so the same weekday
 * always falls in the same column of the chart.
 */
export function startOfWeek(dateKey: DateKey): DateKey {
  const day = new Date(dateKeyToUtc(dateKey)).getUTCDay();
  // The week starts on a Monday, so the Sunday is the last day of the week.
  const offset = day === 0 ? -6 : 1 - day;

  return addDays(dateKey, offset);
}

/**
 * The label of a week of a chart.
 */
export function weekLabel(dateKey: DateKey): string {
  return dateKey;
}

/**
 * The moments that cover a range of local days, in any timezone.
 *
 * The rows are stored with UTC moments and the reports work in local days. A
 * local day never starts more than 14 hours away from UTC, so one day of
 * margin on each side covers every timezone; the rows are then filtered by
 * their local day, which keeps the result exact.
 *
 * The window is what a range of local days means as a range of moments, so
 * every feature that reads a range of days asks for the same window.
 */
export function momentWindow(
  fromDate: DateKey,
  toDate: DateKey,
): { from: string; to: string } {
  const from = new Date(dateKeyToUtc(fromDate) - DAY_MS);
  const to = new Date(dateKeyToUtc(toDate) + DAY_MS + DAY_MS - 1);

  return { from: from.toISOString(), to: to.toISOString() };
}
