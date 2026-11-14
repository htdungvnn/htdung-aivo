/**
 * The trend engine.
 *
 * A trend compares two equivalent periods. The engine never invents a
 * direction: a comparison without enough samples is reported as
 * `insufficient_data`, and a change that is too small to mean anything is
 * reported as `stable`.
 */

import type {
  MetricConfidence,
  TrendDirection,
  TrendResult,
} from "@aivo/types";

/** The configuration of the trend of one metric. */
export type TrendConfig = {
  /** The identifier of the metric. */
  metricId: string;
  /** The number of samples both periods need before a direction is reported. */
  minimumSamples: number;
  /** The smallest absolute change that means something. */
  minimumAbsoluteChange?: number;
  /** The smallest relative change that means something, in percent. */
  minimumPercentageChange?: number;
};

/**
 * The default configuration of a trend.
 *
 * The thresholds are calibration values of the product, not constants of the
 * domain: they live here so that every metric can be tuned without touching
 * the engine.
 */
export const DEFAULT_TREND_CONFIG: Omit<TrendConfig, "metricId"> = {
  minimumSamples: 2,
};

/**
 * The relative change between two averages, in percent.
 *
 * @returns `null` when the previous value is zero: a percentage against zero
 * is not a number, and the caller shows the absolute change instead.
 */
export function calculatePercentageChange(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) {
    return null;
  }

  return ((current - previous) / Math.abs(previous)) * 100;
}

/**
 * The confidence of a comparison, from the number of samples.
 */
export function confidenceForSamples(sampleCount: number): MetricConfidence {
  if (sampleCount >= 7) {
    return "high";
  }

  if (sampleCount >= 3) {
    return "medium";
  }

  return "low";
}

/**
 * Detect the trend of a metric between two periods.
 *
 * The two averages must come from equivalent periods, so the caller compares
 * the current period with the one before it and never with an arbitrary
 * window.
 */
export function detectTrend(
  config: TrendConfig,
  currentValues: number[],
  previousValues: number[],
): TrendResult {
  if (currentValues.length === 0 || previousValues.length === 0) {
    return {
      direction: "insufficient_data",
      sampleCount: Math.min(currentValues.length, previousValues.length),
      confidence: "low",
    };
  }

  const currentAverage = average(currentValues) ?? 0;
  const previousAverage = average(previousValues) ?? 0;
  const absoluteChange = currentAverage - previousAverage;
  const percentageChange = calculatePercentageChange(
    currentAverage,
    previousAverage,
  );
  const sampleCount = Math.min(currentValues.length, previousValues.length);

  if (sampleCount < config.minimumSamples) {
    return {
      direction: "insufficient_data",
      absoluteChange,
      percentageChange: percentageChange ?? undefined,
      currentAverage,
      previousAverage,
      sampleCount,
      confidence: "low",
    };
  }

  return {
    direction: classifyChange(config, absoluteChange, percentageChange),
    absoluteChange,
    percentageChange: percentageChange ?? undefined,
    currentAverage,
    previousAverage,
    sampleCount,
    confidence: confidenceForSamples(sampleCount),
  };
}

/**
 * Classify a change as an upward, a downward or a stable trend.
 */
function classifyChange(
  config: TrendConfig,
  absoluteChange: number,
  percentageChange: number | null,
): TrendDirection {
  const minimumAbsolute = config.minimumAbsoluteChange ?? 0;
  const minimumPercentage = config.minimumPercentageChange ?? 0;

  const absoluteIsMeaningful =
    Math.abs(absoluteChange) >= minimumAbsolute &&
    (minimumPercentage === 0 ||
      (percentageChange !== null &&
        Math.abs(percentageChange) >= minimumPercentage));

  if (!absoluteIsMeaningful) {
    return "stable";
  }

  return absoluteChange > 0 ? "up" : "down";
}

/**
 * The average of a series.
 *
 * @returns `null` when the series is empty, so that an empty series never
 * becomes a zero.
 */
export function average(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  const total = values.reduce((sum, value) => sum + value, 0);

  return total / values.length;
}

/**
 * The share of the expected days that carry a measurement, from 0 to 1.
 */
export function calculateDataCompleteness(
  observedDays: number,
  expectedDays: number,
): number {
  if (expectedDays <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(1, observedDays / expectedDays));
}