/**
 * The body analytics.
 *
 * The body analytics read the measurements of the weight, the height and the
 * goal of the user. Every formula here is deterministic and every missing
 * value stays missing.
 */

import type {
  ChartSeries,
  GoalAnalysis,
  MetricConfidence,
  TrendResult,
} from "@aivo/types";

import { addDays } from "./period";
import { calculateDataCompleteness, detectTrend } from "./trends";

/** One measurement of the weight of the user. */
export type WeightMeasurement = {
  /** The local day of the measurement, as `YYYY-MM-DD`. */
  date: string;
  /** The weight, in kilograms. */
  weightKg: number;
  /** The moment of the measurement, used to order the days. */
  recordedAt: number;
};

/** The inputs of the body analytics. */
export type BodyAnalyticsInput = {
  /** The measurements of the period, in any order. */
  measurements: WeightMeasurement[];
  /** The height of the user, in centimeters. */
  heightCm: number | null;
  /** The weight the user aims for, in kilograms. */
  targetWeightKg: number | null;
  /** The number of days of the period. */
  expectedDays: number;
};

/** The result of the body analytics. */
export type BodyAnalyticsResult = {
  currentWeightKg: number | null;
  startingWeightKg: number | null;
  targetWeightKg: number | null;
  weightChangeKg: number | null;
  weightChangePercent: number | null;
  bmi: number | null;
  weightMovingAverageKg: number | null;
  dataCompleteness: number;
  sampleCount: number;
  confidence: MetricConfidence;
  weightSeries: ChartSeries;
  weightMovingAverageSeries: ChartSeries;
  /**
   * The body mass index of every measured day, as a chart series.
   *
   * The series is empty when the height of the user is unknown: a body mass
   * index without a height is not a number, and a chart of empty points
   * would read as "the user did not move".
   */
  bmiSeries: ChartSeries;
};

/**
 * The configuration of the trend of the weight.
 *
 * A change of a tenth of a kilogram is the smallest change that means
 * something: below it, the weight is noise.
 */
export const WEIGHT_TREND_CONFIG = {
  metricId: "body.weight",
  minimumSamples: 2,
  minimumAbsoluteChange: 0.1,
} as const;

/**
 * The body mass index.
 *
 * @returns `null` when the height is unknown: a BMI without a height is not
 * a number.
 */
export function calculateBmi(
  weightKg: number | null,
  heightCm: number | null,
): number | null {
  if (weightKg === null || heightCm === null || heightCm <= 0) {
    return null;
  }

  const heightMeters = heightCm / 100;

  return weightKg / (heightMeters * heightMeters);
}

/**
 * The progress towards a weight goal, from 0 to 1.
 *
 * @returns `null` when the start, the current weight or the target is
 * unknown, or when the start and the target are the same: there is no
 * progress to make towards a weight the user already reached.
 */
export function calculateWeightGoalProgress(
  start: number | null,
  current: number | null,
  target: number | null,
): number | null {
  if (start === null || current === null || target === null) {
    return null;
  }

  const span = start - target;

  if (span === 0) {
    return null;
  }

  const progress = (start - current) / span;

  return Math.max(0, Math.min(1, progress));
}

/**
 * The moving average of a series over a window of days.
 *
 * The average of a day uses the measurements of the seven days that end on
 * it. A day without a measurement is skipped instead of being counted as a
 * zero, and a day without any measurement at all has no value.
 */
export function calculateMovingAverage(
  measurements: WeightMeasurement[],
  windowDays = 7,
): (number | null)[] {
  if (measurements.length === 0) {
    return [];
  }

  const days = [
    ...new Set(measurements.map((measurement) => measurement.date)),
  ].sort();

  return days.map((day) => {
    const windowStart = addDays(day, -(windowDays - 1));
    const inWindow = measurements.filter(
      (measurement) =>
        measurement.date >= windowStart && measurement.date <= day,
    );

    if (inWindow.length === 0) {
      return null;
    }

    const total = inWindow.reduce(
      (sum, measurement) => sum + measurement.weightKg,
      0,
    );

    return total / inWindow.length;
  });
}

/**
 * The change of the weight over the period.
 */
export function calculateWeightChange(
  startingWeightKg: number | null,
  currentWeightKg: number | null,
): number | null {
  if (startingWeightKg === null || currentWeightKg === null) {
    return null;
  }

  return currentWeightKg - startingWeightKg;
}

/**
 * The last measurement of every day.
 *
 * When the user weighs themselves twice in a day, the last measurement is
 * the one that counts: it is the freshest.
 */
export function latestMeasurementPerDay(
  measurements: WeightMeasurement[],
): WeightMeasurement[] {
  const byDay = new Map<string, WeightMeasurement>();

  for (const measurement of measurements) {
    const existing = byDay.get(measurement.date);

    if (!existing || measurement.recordedAt >= existing.recordedAt) {
      byDay.set(measurement.date, measurement);
    }
  }

  return [...byDay.values()].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}

/**
 * Calculate the body analytics of a period.
 */
export function calculateBodyAnalytics(
  input: BodyAnalyticsInput,
): BodyAnalyticsResult {
  const daily = latestMeasurementPerDay(input.measurements);
  const first = daily[0] ?? null;
  const last = daily[daily.length - 1] ?? null;

  const currentWeightKg = last?.weightKg ?? null;
  const startingWeightKg = first?.weightKg ?? null;
  const weightChangeKg = calculateWeightChange(
    startingWeightKg,
    currentWeightKg,
  );

  const movingAverages = calculateMovingAverage(daily);
  const movingAverageOfLast = movingAverages[movingAverages.length - 1] ?? null;

  const weightSeries: ChartSeries = {
    id: "body.weight",
    labelKey: "engineCopy.series.body.weight",
    unit: "kg",
    points: daily.map((measurement) => ({
      timestamp: measurement.date,
      value: measurement.weightKg,
    })),
  };

  const weightMovingAverageSeries: ChartSeries = {
    id: "body.weight_ma7",
    labelKey: "engineCopy.series.body.weight_ma7",
    unit: "kg",
    points: daily.map((measurement, index) => ({
      timestamp: measurement.date,
      value: movingAverages[index] ?? null,
    })),
  };

  const weightChangePercent =
    weightChangeKg !== null &&
    startingWeightKg !== null &&
    startingWeightKg !== 0
      ? (weightChangeKg / startingWeightKg) * 100
      : null;

  const bmiSeries: ChartSeries = {
    id: "body.bmi",
    labelKey: "engineCopy.series.body.bmi",
    unit: "kg/m²",
    points: daily
      .map((measurement) => ({
        timestamp: measurement.date,
        value: calculateBmi(measurement.weightKg, input.heightCm),
      }))
      .filter(
        (point): point is { timestamp: string; value: number } =>
          point.value !== null,
      ),
  };

  const dataCompleteness = calculateDataCompleteness(
    daily.length,
    input.expectedDays,
  );

  return {
    currentWeightKg,
    startingWeightKg,
    targetWeightKg: input.targetWeightKg,
    weightChangeKg,
    weightChangePercent,
    bmi: calculateBmi(currentWeightKg, input.heightCm),
    weightMovingAverageKg: movingAverageOfLast,
    dataCompleteness,
    sampleCount: daily.length,
    confidence: confidenceForCompleteness(dataCompleteness, daily.length),
    weightSeries,
    weightMovingAverageSeries,
    bmiSeries,
  };
}

/**
 * Calculate the goal analytics of a user.
 *
 * The start of the goal is the weight the user had when the goal began, not
 * the weight of the first day of the period: a goal that started three
 * months ago is measured against the weight of three months ago. The caller
 * therefore passes the start weight it resolved from the owning domains, and
 * the weight of the period is the fallback.
 */
export function calculateGoalAnalytics(
  body: BodyAnalyticsResult,
  goalType: GoalAnalysis["type"],
  options: { startWeightKg?: number | null } = {},
): GoalAnalysis {
  const startWeightKg =
    options.startWeightKg !== undefined
      ? options.startWeightKg
      : body.startingWeightKg;
  const targetWeightKg = body.targetWeightKg;

  return {
    type: goalType,
    progressPercent: calculateWeightGoalProgress(
      startWeightKg,
      body.currentWeightKg,
      targetWeightKg,
    ),
    startWeightKg,
    targetWeightKg,
    currentWeightKg: body.currentWeightKg,
    confidence: body.confidence,
  };
}

/**
 * The confidence of a body analysis.
 *
 * The confidence depends on how complete the data is and on the number of
 * measurements: a single measurement of the weight is not a trend.
 */
export function confidenceForCompleteness(
  dataCompleteness: number,
  sampleCount: number,
): MetricConfidence {
  if (sampleCount >= 7 && dataCompleteness >= 0.5) {
    return "high";
  }

  if (sampleCount >= 3) {
    return "medium";
  }

  return "low";
}

/**
 * The trend of the weight, from the averages of two periods.
 */
export function buildWeightTrend(
  currentValues: number[],
  previousValues: number[],
): TrendResult {
  return detectTrend(WEIGHT_TREND_CONFIG, currentValues, previousValues);
}
