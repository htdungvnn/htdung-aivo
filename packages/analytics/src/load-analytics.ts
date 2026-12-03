/**
 * The load analytics of the training.
 *
 * The load of the user is described by three numbers:
 *
 * - the **acute** load: the load of the last 7 days;
 * - the **chronic** load: the average daily load of the last 28 days;
 * - the **acute to chronic workload ratio**: the acute load divided by the
 *   chronic one.
 *
 * The ratio is a heuristic with a wide error band. It is a prompt to rest,
 * never a diagnosis, and it is only shown with its plain-language
 * consequence.
 */

import { addDays } from "./period";

/** The load of one day of the training. */
export type LoadDayInput = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  /** The load of the day, in arbitrary units. */
  load: number;
};

/** The load analytics of a user. */
export type LoadAnalytics = {
  /** The load of the last 7 days. */
  acuteLoad: number;
  /** The average daily load of the last 28 days. */
  chronicLoad: number;
  /**
   * The acute to chronic workload ratio.
   *
   * It is `null` when there is not enough history for it: the ratio needs 28
   * days, and a ratio built on a week is a guess.
   */
  acwr: number | null;
  /** The monotony of the daily load of the last 7 days. */
  monotony: number | null;
  /** The strain of the last 7 days. */
  strain: number | null;
};

/** The number of days of the acute window. */
export const ACUTE_WINDOW_DAYS = 7;

/** The number of days of the chronic window. */
export const CHRONIC_WINDOW_DAYS = 28;

/**
 * The maximum monotony the engine reports.
 *
 * A week with the same load every day has no standard deviation, so the raw
 * formula diverges. The engine clamps it to this finite maximum instead of
 * returning an infinite value, which the JSON of the API could not carry.
 */
export const MONOTONY_MAX = 10;

/**
 * The states of the ratio.
 *
 * The state is what the user reads; the ratio stays internal.
 */
export const ACWR_STATES = [
  { maximum: 0.8, state: "DETRAINING" },
  { maximum: 1.3, state: "SWEET_SPOT" },
  { maximum: 1.5, state: "CAUTION" },
  { maximum: Number.POSITIVE_INFINITY, state: "HIGH_RISK" },
] as const;

/**
 * The state of the ratio.
 */
export type AcwrState = (typeof ACWR_STATES)[number]["state"];

/**
 * Map a ratio onto its state.
 */
export function acwrState(acwr: number): AcwrState {
  const match = ACWR_STATES.find((candidate) => acwr < candidate.maximum);

  return match?.state ?? "HIGH_RISK";
}

/**
 * The load analytics of a user.
 *
 * @param days The load of every day, most recent last.
 * @param today The local day, as `YYYY-MM-DD`.
 *
 * @returns The analytics, or `null` when the user never trained.
 */
export function calculateLoadAnalytics(
  days: LoadDayInput[],
  today: string,
): LoadAnalytics | null {
  if (days.length === 0) {
    return null;
  }

  const acuteDays = days.filter(
    (day) => day.date > addDays(today, -ACUTE_WINDOW_DAYS) && day.date <= today,
  );

  const chronicDays = days.filter(
    (day) =>
      day.date > addDays(today, -CHRONIC_WINDOW_DAYS) && day.date <= today,
  );

  if (acuteDays.length === 0 && chronicDays.length === 0) {
    return null;
  }

  const acuteLoad = acuteDays.reduce((sum, day) => sum + day.load, 0);

  const chronicLoad =
    chronicDays.length === 0
      ? 0
      : chronicDays.reduce((sum, day) => sum + day.load, 0) /
        CHRONIC_WINDOW_DAYS;

  // The ratio needs the whole chronic window: below 28 days of history the
  // ratio would move with a single session, so it stays missing.
  const acwr =
    chronicDays.length < CHRONIC_WINDOW_DAYS || chronicLoad <= 0
      ? null
      : acuteLoad / chronicLoad;

  const monotony = calculateMonotony(acuteDays);

  const strain =
    monotony === null ? null : acuteLoad * (1 + monotony);

  return {
    acuteLoad: Math.round(acuteLoad),
    chronicLoad: Math.round(chronicLoad),
    acwr: acwr === null ? null : Number(acwr.toFixed(2)),
    monotony: monotony === null ? null : Number(monotony.toFixed(2)),
    strain: strain === null ? null : Math.round(strain),
  };
}

/**
 * The monotony of the daily load.
 *
 * The monotony is the mean daily load divided by the standard deviation of
 * the daily load. A week with the same load every day has a high monotony:
 * the body never gets a lighter day.
 *
 * @returns `null` when there is not enough spread to divide by.
 */
export function calculateMonotony(days: LoadDayInput[]): number | null {
  if (days.length < 2) {
    return null;
  }

  const loads = days.map((day) => day.load);
  const mean = loads.reduce((sum, load) => sum + load, 0) / loads.length;

  if (mean <= 0) {
    return null;
  }

  const variance =
    loads.reduce((sum, load) => sum + (load - mean) ** 2, 0) / loads.length;

  const deviation = Math.sqrt(variance);

  if (deviation <= 0) {
    // Every day carried the same load: the monotony is at its maximum. The
    // value is clamped to a finite maximum, because an infinite monotony
    // would serialize to `null` in JSON and read as "no data" exactly when
    // the monotony is at its highest.
    return MONOTONY_MAX;
  }

  return mean / deviation;
}
