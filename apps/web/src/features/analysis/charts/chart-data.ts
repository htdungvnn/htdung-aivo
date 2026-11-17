"use client";

import type { ChartSeries } from "@aivo/types";
import type { ChartColorRole } from "@aivo/theme";
import {
  shortDateLabel as formatShortDateLabel,
  type Locale,
} from "@aivo/i18n";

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
 * around, it never calculates a value.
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
  const dates = [
    ...new Set(series.flatMap((entry) => entry.points.map((point) => point.timestamp))),
  ].sort();

  return dates.map((date) => {
    const datum: ChartDatum = { date, label: date };

    for (const entry of series) {
      const point = entry.points.find(
        (candidate) => candidate.timestamp === date,
      );

      datum[entry.id] = point?.value ?? null;
    }

    return datum;
  });
}

/**
 * The label of a date on the axis.
 *
 * The short form of the day is enough on a chart, and the full date stays
 * available in the tooltip. The order of the day and the month follows the
 * locale of the visitor.
 */
export function shortDateLabel(locale: Locale, date: string): string {
  return formatShortDateLabel(locale, date);
}

/**
 * The share of a track a progress fills.
 *
 * The progress comes from the server and may exceed its target; the track
 * itself never draws past full. A missing progress stays missing, so an
 * empty day never reads as a day at zero.
 */
export function fillOf(progress: number | null): number | null {
  if (progress === null || !Number.isFinite(progress)) {
    return null;
  }

  return Math.max(0, Math.min(1, progress));
}
