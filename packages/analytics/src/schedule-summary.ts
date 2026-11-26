/**
 * The progress of a day of the schedule.
 *
 * The design of the day opens with a bar and a share: "0 / 10 hoạt động đã
 * xong" and "0%". The share is a formula, so it belongs here and never in a
 * client: the Web app and the Mobile app show the same bar for the same day.
 *
 * The module is pure. It reads no clock and no database, so the same day
 * always produces the same numbers.
 */

import type { ScheduleDaySummary } from "@aivo/types";

/**
 * The progress of a day.
 *
 * The share is a whole number between 0 and 100, so the bar never shows a
 * fraction of a pixel.
 */
export type ScheduleDayProgress = {
  /** The number of activities that are done. */
  completed: number;
  /** The number of activities of the day. */
  total: number;
  /** The share of the activities that are done, between 0 and 100. */
  percent: number;
};

/**
 * The progress of a day of the schedule.
 *
 * A day without an activity is at 0% and never at 100%: an empty day is
 * not a finished day. The activities that were skipped or missed do not
 * count as done, because they never happened.
 *
 * @param summary The summary the engine counted.
 */
export function scheduleDayProgress(
  summary: ScheduleDaySummary,
): ScheduleDayProgress {
  const total = summary.totalItems;
  const completed = summary.completedItems;

  if (total <= 0) {
    return { completed, total, percent: 0 };
  }

  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}
