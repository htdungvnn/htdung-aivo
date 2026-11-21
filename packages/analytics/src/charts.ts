/**
 * The chart data.
 *
 * The chart components never calculate anything: they consume the series the
 * engine built and draw them. The module therefore only aggregates and
 * downsamples, so that a chart never receives thousands of raw points.
 */

import type { AnalysisPeriod, ChartSeries, CopyDescriptor } from "@aivo/types";

/** The resolution of a chart, per period. */
export type ChartResolution = "daily" | "weekly" | "monthly";

/**
 * The resolution of every period.
 *
 * A chart of a year is drawn with weeks and a chart of the whole history is
 * drawn with months: the reader compares the shape of a line, not thousands
 * of dots.
 */
export const PERIOD_RESOLUTION: Record<AnalysisPeriod, ChartResolution> = {
  "7d": "daily",
  "30d": "daily",
  "3m": "weekly",
  "6m": "weekly",
  "1y": "weekly",
  all: "monthly",
};

/**
 * The largest number of points a chart may carry.
 *
 * A series longer than this is downsampled before it reaches the renderer.
 */
export const MAX_CHART_POINTS = 400;

/**
 * Aggregate the points of a series into buckets.
 *
 * A bucket without a measurement stays empty: a missing day is never a zero.
 */
export function aggregateSeries(
  series: ChartSeries,
  resolution: ChartResolution,
): ChartSeries {
  if (resolution === "daily") {
    return series;
  }

  const buckets = new Map<string, number[]>();

  for (const point of series.points) {
    const key = bucketKey(point.timestamp, resolution);
    const values = buckets.get(key) ?? [];
    values.push(point.value ?? Number.NaN);
    buckets.set(key, values);
  }

  const points = [...buckets.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([timestamp, values]) => {
      const known = values.filter((value) => !Number.isNaN(value));

      if (known.length === 0) {
        return { timestamp, value: null };
      }

      return {
        timestamp,
        value: known.reduce((sum, value) => sum + value, 0) / known.length,
      };
    });

  return { ...series, points };
}

/**
 * The key of the bucket a day belongs to.
 */
export function bucketKey(
  timestamp: string,
  resolution: ChartResolution,
): string {
  if (resolution === "daily") {
    return timestamp;
  }

  if (resolution === "weekly") {
    const day = new Date(`${timestamp}T00:00:00Z`).getUTCDay();
    const offset = day === 0 ? -6 : 1 - day;
    const monday = new Date(
      Date.parse(`${timestamp}T00:00:00Z`) + offset * 86_400_000,
    );

    return monday.toISOString().slice(0, 10);
  }

  return `${timestamp.slice(0, 7)}-01`;
}

/**
 * Downsample a series to at most a number of points.
 *
 * The points are picked evenly, so the shape of the line survives. The first
 * and the last point are always kept, because they carry the boundaries of
 * the period.
 */
export function downsample(
  series: ChartSeries,
  maximumPoints = MAX_CHART_POINTS,
): ChartSeries {
  const points = series.points;

  if (points.length <= maximumPoints) {
    return series;
  }

  const step = points.length / maximumPoints;
  const kept: ChartSeries["points"] = [];

  for (let index = 0; index < maximumPoints; index += 1) {
    const point = points[Math.floor(index * step)];
    if (point) {
      kept.push(point);
    }
  }

  const last = points[points.length - 1];
  if (last && kept[kept.length - 1]?.timestamp !== last.timestamp) {
    kept.push(last);
  }

  return { ...series, points: kept };
}

/**
 * Prepare a series for a chart of a period.
 *
 * The series is aggregated to the resolution of the period and downsampled,
 * so the renderer always receives a series it can draw.
 */
export function prepareSeries(
  series: ChartSeries,
  period: AnalysisPeriod,
): ChartSeries {
  const aggregated = aggregateSeries(series, PERIOD_RESOLUTION[period]);

  return downsample(aggregated);
}

/**
 * The bounds of the vertical axis of a series.
 *
 * A target is included in the bounds, so the target line is always visible.
 */
export function computeYDomain(
  series: ChartSeries[],
  target?: number,
): { min: number; max: number } | null {
  const values = series
    .flatMap((entry) => entry.points)
    .map((point) => point.value)
    .filter((value): value is number => value !== null);

  if (target !== undefined) {
    values.push(target);
  }

  if (values.length === 0) {
    return null;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    return { min: min - 1, max: max + 1 };
  }

  const padding = (max - min) * 0.1;

  return { min: min - padding, max: max + padding };
}

/**
 * The summary of a chart, for the readers who cannot see it.
 *
 * Every chart carries one, so the information of the chart is never only
 * visual.
 *
 * The summary is a copy descriptor, like every other sentence of the engine:
 * the client writes it in the language of the reader.
 */
export function buildChartSummary(
  series: ChartSeries,
  unit: string,
): CopyDescriptor {
  const known = series.points.filter(
    (point): point is { timestamp: string; value: number } =>
      point.value !== null,
  );

  if (known.length === 0) {
    return { key: "engineCopy.chart.noMeasurement" };
  }

  const first = known[0]!;
  const last = known[known.length - 1]!;
  const change = last.value - first.value;

  return {
    key: "engineCopy.chart.summary",
    vars: {
      label: series.labelKey,
      value: last.value,
      unit,
      date: last.timestamp,
      change: `${change >= 0 ? "+" : ""}${change.toFixed(1)}`,
      from: first.timestamp,
    },
  };
}