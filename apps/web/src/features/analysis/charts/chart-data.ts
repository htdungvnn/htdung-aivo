"use client";

import type { ChartSeries } from "@aivo/types";
import type { ChartColorRole } from "@aivo/theme";
import { alignSeries } from "@aivo/analysis-content";

export { fillOf } from "@aivo/analysis-content";
export { shortDateLabel } from "@aivo/i18n";

/**
 * The tokens the charts use.
 *
 * The charts read the CSS variables of the design system, so a chart follows
 * the theme of the app without a single hardcoded color.
 */
export const CHART_TOKENS = {
  brand: "var(--aivo-brand)",
  series: "var(--aivo-series)",
  muted: "var(--aivo-muted)",
  line: "var(--aivo-line)",
  ink: "var(--aivo-ink)",
  danger: "var(--aivo-danger)",
} as const;

/**
 * The color of every metric on every chart.
 *
 * The values live in `globals.css` and are the ones of `chartPaletteFor` of
 * `@aivo/theme`, so a metric has the same color on the Web and on Mobile,
 * in the dark and in the light theme.
 */
export const CHART_COLORS: Record<ChartColorRole, string> = {
  body: "var(--aivo-chart-body)",
  energy: "var(--aivo-chart-energy)",
  protein: "var(--aivo-chart-protein)",
  carbs: "var(--aivo-chart-carbs)",
  fat: "var(--aivo-chart-fat)",
  workout: "var(--aivo-chart-workout)",
  activity: "var(--aivo-chart-activity)",
  consistency: "var(--aivo-chart-consistency)",
};

/**
 * The series of a chart, as Recharts reads it.
 *
 * Recharts expects a flat array of points, so the normalized series of the
 * API is pivoted here. The pivot is pure presentation: it moves the data
 * around, it never calculates a value. The alignment of the days is the
 * shared one of `@aivo/analysis-content`, so the Web and the Mobile render
 * the same days with the same missing values.
 */
export type ChartDatum = {
  /** The local date of the point, as `YYYY-MM-DD`. */
  date: string;
  /** The label of the axis. */
  label: string;
  [seriesId: string]: string | number | null;
};

/**
 * Pivot a set of series into the flat array Recharts reads.
 *
 * The points of every series are aligned on their date, so a day that only
 * one series carries keeps a `null` for the others instead of a zero.
 */
export function pivotSeries(series: ChartSeries[]): ChartDatum[] {
  return alignSeries(series).map((day) => {
    const datum: ChartDatum = { date: day.date, label: day.date };

    for (const value of day.values) {
      datum[value.id] = value.value;
    }

    return datum;
  });
}
