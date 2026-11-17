/**
 * The days a measurement can be logged for, counted back from today.
 *
 * A weight is logged the day it is taken, or caught up a few days later. The
 * form offers those days as choices instead of a free date field.
 */
export const MEASUREMENT_DAYS = [0, 1, 2, 3] as const;

/**
 * The moment of a measurement taken `daysAgo` days before `now`.
 *
 * The moment keeps the time of day of the device, because that is the
 * calendar the user thinks in, and the server decides which day a moment
 * belongs to in the timezone of the user.
 */
export function measurementMoment(now: Date, daysAgo: number): Date {
  const moment = new Date(now.getTime());

  // `setDate` moves the calendar day and keeps the local time of day, so a
  // day across a change of month or of daylight saving stays a whole day.
  moment.setDate(moment.getDate() - daysAgo);

  return moment;
}
