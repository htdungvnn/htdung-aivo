import type { ChartSeries } from "@aivo/types";
import {
  formatNumber,
  shortDateLabel as formatShortDateLabel,
  type Locale,
} from "@aivo/i18n";

/**
 * The chart data of AIVO on the device.
 *
 * The helpers below only move the data around: they never calculate a value
 * of their own. Every number of a chart comes from the server.
 */

/**
 * The slot a series occupies in a chart row.
 *
 * The chart library infers its axis keys from the shape of the data, so the
 * rows use a fixed set of column names instead of the id of the series. The
 * id of the series is kept in the `slots` list, so a screen can still map a
 * column back to the series it came from.
 */
export type ChartSeriesSlot = "s0" | "s1" | "s2" | "s3";

/** The columns a chart row carries. */
export type ChartRow = {
  /** The local date of the point, as `YYYY-MM-DD`. */
  date: string;
} & Partial<Record<ChartSeriesSlot, number | null>>;

/**
 * The columns of a chart, in the order the series were given.
 */
export type ChartSlots = {
  /** The slot of every series, in the order of the series list. */
  slots: ChartSeriesSlot[];
  /** The id of the server series of every slot. */
  ids: string[];
};

/**
 * The slot of the n-th series.
 */
export function slotOf(index: number): ChartSeriesSlot {
  return `s${index}` as ChartSeriesSlot;
}

/**
 * Pivot a set of series into the rows the chart library reads.
 *
 * The points of every series are aligned on their date, so a day that only
 * one series carries keeps a `null` for the others instead of a zero.
 */
export function pivotSeries(series: readonly ChartSeries[]): {
  rows: ChartRow[];
  slots: ChartSlots;
} {
  const slots = series.map((_, index) => slotOf(index));
  const dates = [
    ...new Set(
      series.flatMap((entry) => entry.points.map((point) => point.timestamp)),
    ),
  ].sort();

  const rows: ChartRow[] = dates.map((date) => {
    const row: ChartRow = { date };

    series.forEach((entry, index) => {
      const point = entry.points.find(
        (candidate) => candidate.timestamp === date,
      );

      row[slots[index]!] = point?.value ?? null;
    });

    return row;
  });

  return {
    rows,
    slots: { slots, ids: series.map((entry) => entry.id) },
  };
}

/**
 * The label of a date on the axis.
 *
 * The order of the day and the month follows the locale of the visitor, so
 * an English reader never has to guess what `07/11` means.
 */
export function shortDateLabel(locale: Locale, date: string): string {
  return formatShortDateLabel(locale, date);
}

/**
 * The bounds of the vertical axis of a chart.
 *
 * The bounds only cover the values the server sent, so the chart never shows
 * an axis that reaches further than the data.
 */
export function yDomainOf(
  series: ChartSeries[],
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
 * The fill of a ring or of a meter.
 *
 * The server sends the progress of every card, from 0 to 1 and beyond when
 * the target is passed. The chart never divides a value by a target of its
 * own: it only bounds the progress to what a ring can draw. A missing
 * progress stays missing, so the chart draws an empty track and says so
 * instead of drawing a zero.
 */
export function fillOf(progress: number | null | undefined): number | null {
  if (progress === null || progress === undefined || Number.isNaN(progress)) {
    return null;
  }

  return Math.min(1, Math.max(0, progress));
}

/**
 * A color of the palette with an opacity.
 *
 * The palette is written as `#RRGGBB`, so the opacity is appended as a pair
 * of hexadecimal digits. A color in another notation is kept as it is.
 */
export function withAlpha(color: string, alpha: number): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    return color;
  }

  const byte = Math.round(Math.min(1, Math.max(0, alpha)) * 255);

  return `${color}${byte.toString(16).padStart(2, "0").toUpperCase()}`;
}

/**
 * The step between two ticks of the vertical axis.
 *
 * The chart library places its ticks on the "nice" steps of d3 (1, 2 or 5
 * times a power of ten), so the step is computed the same way: the labels
 * then carry exactly the decimals the ticks need.
 */
export function tickStepOf(domain: [number, number], tickCount: number): number {
  const range = Math.abs(domain[1] - domain[0]);

  if (range === 0 || tickCount <= 0) {
    return 1;
  }

  const raw = range / tickCount;
  const power = 10 ** Math.floor(Math.log10(raw));
  const error = raw / power;
  const factor =
    error >= Math.sqrt(50) ? 10 : error >= Math.sqrt(10) ? 5 : error >= Math.SQRT2 ? 2 : 1;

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
