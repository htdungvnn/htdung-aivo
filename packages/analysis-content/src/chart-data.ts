import type { ChartSeries } from "@aivo/types";
import {
  formatNumber,
  type Locale,
} from "@aivo/i18n";

/**
 * The platform-neutral shaping of a chart.
 *
 * The two clients render their charts with different renderers, but the data
 * underneath is the same series of the same engine. The helpers here only
 * move that data around: they never calculate a value of their own, so the
 * two renderers can never disagree about a number.
 */

/** A point of one series, as the pivot reads it. */
export type AlignedValue = {
  /** The id of the series the value came from. */
  id: string;
  /** The value of the point, or `null` when the series has no point that day. */
  value: number | null;
};

/** One day of a chart, with the value of every series on it. */
export type AlignedDay = {
  /** The local date of the day, as `YYYY-MM-DD`. */
  date: string;
  /** The value of every series on the day, in the order of the series list. */
  values: AlignedValue[];
};

/**
 * Align the points of a set of series on their date.
 *
 * A day that only one series carries keeps a `null` for the others instead
 * of a zero: a missing measurement is not a measurement of zero.
 */
export function alignSeries(
  series: readonly ChartSeries[],
): AlignedDay[] {
  const dates = [
    ...new Set(
      series.flatMap((entry) => entry.points.map((point) => point.timestamp)),
    ),
  ].sort();

  return dates.map((date) => ({
    date,
    values: series.map((entry) => {
      const point = entry.points.find(
        (candidate) => candidate.timestamp === date,
      );

      return { id: entry.id, value: point?.value ?? null };
    }),
  }));
}

/**
 * The bounds of the vertical axis of a chart.
 *
 * The bounds only cover the values the server sent, so the chart never shows
 * an axis that reaches further than the data.
 */
export function yDomainOf(
  series: readonly ChartSeries[],
): [number, number] | undefined {
  const values = series.flatMap((entry) =>
    entry.points
      .map((point) => point.value)
      .filter((value): value is number => value !== null),
  );

  if (values.length === 0) {
    return undefined;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);

  // A series that never goes below zero (a count, a weight, a number of
  // minutes) keeps its axis at zero and above, so a flat week of zeros
  // never prints a negative count.
  const floor = min >= 0 ? 0 : -Infinity;

  // A flat series would collapse the axis, so it keeps a small band around
  // its only value.
  if (min === max) {
    return [Math.max(floor, min - 1), max + 1];
  }

  return [min, max];
}

/**
 * The step between two ticks of the vertical axis.
 *
 * The ticks sit on the "nice" steps of d3 (1, 2 or 5 times a power of ten),
 * so the step is computed the same way: the labels then carry exactly the
 * decimals the ticks need.
 */
export function tickStepOf(
  domain: [number, number],
  tickCount: number,
): number {
  const range = Math.abs(domain[1] - domain[0]);

  if (range === 0 || tickCount <= 0) {
    return 1;
  }

  const raw = range / tickCount;
  const power = 10 ** Math.floor(Math.log10(raw));
  const error = raw / power;
  const factor =
    error >= Math.sqrt(50)
      ? 10
      : error >= Math.sqrt(10)
        ? 5
        : error >= Math.SQRT2
          ? 2
          : 1;

  return factor * power;
}

/**
 * The label of a tick of the vertical axis.
 *
 * The label keeps the decimals of the step, so two ticks never print the
 * same label: the weight axis used to read "86, 86, 85, 85" because 85.5 and
 * 86 were both rounded to 86. The separators follow the locale.
 */
export function yAxisLabel(
  locale: Locale,
  value: number,
  domain: [number, number] | undefined,
  tickCount: number,
): string {
  const step = domain ? tickStepOf(domain, tickCount) : 1;
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));

  return formatNumber(locale, value, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

/**
 * The fill of a ring or of a track.
 *
 * The server sends the progress of a card from 0 to 1 and beyond when the
 * target is passed. The renderer never divides a value by a target of its
 * own: it only bounds the progress to what a track can draw. A missing
 * progress stays missing, so the track draws empty and says so instead of
 * drawing a zero.
 */
export function fillOf(progress: number | null | undefined): number | null {
  if (
    progress === null ||
    progress === undefined ||
    !Number.isFinite(progress)
  ) {
    return null;
  }

  return Math.min(1, Math.max(0, progress));
}
