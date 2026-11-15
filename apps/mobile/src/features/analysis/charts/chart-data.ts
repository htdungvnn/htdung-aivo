import type { ChartSeries } from "@aivo/types";
import {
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

  // A flat series would collapse the axis, so it keeps a small band around
  // its only value.
  if (min === max) {
    return [min - 1, max + 1];
  }

  return [min, max];
}
