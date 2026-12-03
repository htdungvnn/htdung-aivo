import type { ChartSeries } from "@aivo/types";

import {
  alignSeries,
  fillOf,
  tickStepOf,
  yDomainOf,
  yAxisLabel,
} from "@aivo/analysis-content";

/**
 * The chart data of AIVO on the device.
 *
 * The platform-neutral shaping lives in `@aivo/analysis-content`, so the two
 * renderers can never disagree about a number. What stays here is what the
 * chart library of the device imposes: the slot keys it infers and the
 * colors it reads from the palette.
 */

export { alignSeries, fillOf, tickStepOf, yDomainOf, yAxisLabel };
export { shortDateLabel } from "@aivo/i18n";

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
  const aligned = alignSeries(series);

  const rows: ChartRow[] = aligned.map((day) => {
    const row: ChartRow = { date: day.date };

    day.values.forEach((value, index) => {
      row[slots[index]!] = value.value;
    });

    return row;
  });

  return {
    rows,
    slots: { slots, ids: series.map((entry) => entry.id) },
  };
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
