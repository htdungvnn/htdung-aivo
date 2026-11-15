import { describe, expect, it } from "vitest";

import {
  buildWeightTrend,
  calculateBmi,
  calculateBodyAnalytics,
  calculateMovingAverage,
  calculateWeightChange,
  calculateWeightGoalProgress,
  confidenceForCompleteness,
  latestMeasurementPerDay,
} from "./body";

/**
 * A measurement of the weight on a day.
 */
function measurement(date: string, weightKg: number, recordedAt = 0) {
  return { date, weightKg, recordedAt };
}

describe("the body mass index", () => {
  it("computes the BMI", () => {
    expect(calculateBmi(76.8, 175)).toBeCloseTo(25.08, 2);
  });

  it("returns null without a height", () => {
    expect(calculateBmi(76.8, null)).toBeNull();
  });

  it("returns null without a weight", () => {
    expect(calculateBmi(null, 175)).toBeNull();
  });

  it("returns null for a height of zero", () => {
    expect(calculateBmi(76.8, 0)).toBeNull();
  });
});

describe("the progress towards a weight goal", () => {
  it("computes the progress of a weight loss", () => {
    expect(
      calculateWeightGoalProgress(80, 76, 72),
    ).toBeCloseTo(0.5);
  });

  it("clamps a progress that overshoots the target", () => {
    expect(calculateWeightGoalProgress(80, 68, 72)).toBe(1);
  });

  it("clamps a progress that goes the wrong way", () => {
    expect(calculateWeightGoalProgress(80, 84, 72)).toBe(0);
  });

  it("returns null without a start weight", () => {
    expect(calculateWeightGoalProgress(null, 76, 72)).toBeNull();
  });

  it("returns null without a target weight", () => {
    expect(calculateWeightGoalProgress(80, 76, null)).toBeNull();
  });

  it("returns null when the start and the target are the same", () => {
    expect(calculateWeightGoalProgress(80, 80, 80)).toBeNull();
  });
});

describe("the change of the weight", () => {
  it("computes the change", () => {
    expect(calculateWeightChange(78.4, 76.8)).toBeCloseTo(-1.6);
  });

  it("returns null without a value", () => {
    expect(calculateWeightChange(78.4, null)).toBeNull();
  });
});

describe("the measurements of a day", () => {
  it("keeps the last measurement of a day", () => {
    const daily = latestMeasurementPerDay([
      measurement("2026-11-01", 78.4, 100),
      measurement("2026-11-01", 78.1, 200),
    ]);

    expect(daily).toHaveLength(1);
    expect(daily[0]!.weightKg).toBe(78.1);
  });

  it("orders the days", () => {
    const daily = latestMeasurementPerDay([
      measurement("2026-11-03", 77.0),
      measurement("2026-11-01", 78.4),
    ]);

    expect(daily.map((entry) => entry.date)).toEqual([
      "2026-11-01",
      "2026-11-03",
    ]);
  });
});

describe("the moving average", () => {
  it("averages the measurements of the window", () => {
    const values = calculateMovingAverage([
      measurement("2026-11-01", 78),
      measurement("2026-11-02", 77),
    ]);

    expect(values[0]).toBe(78);
    expect(values[1]).toBe(77.5);
  });

  it("skips the days without a measurement", () => {
    const values = calculateMovingAverage([
      measurement("2026-11-01", 78),
      measurement("2026-11-05", 77),
    ]);

    expect(values).toEqual([78, 77.5]);
  });

  it("returns an empty series without a measurement", () => {
    expect(calculateMovingAverage([])).toEqual([]);
  });
});

describe("the body analytics", () => {
  it("reads the current and the starting weight", () => {
    const body = calculateBodyAnalytics({
      measurements: [
        measurement("2026-11-01", 78.4),
        measurement("2026-11-14", 76.8),
      ],
      heightCm: 175,
      targetWeightKg: 72,
      expectedDays: 14,
    });

    expect(body.currentWeightKg).toBe(76.8);
    expect(body.startingWeightKg).toBe(78.4);
    expect(body.weightChangeKg).toBeCloseTo(-1.6);
    expect(body.bmi).toBeCloseTo(25.08, 2);
    expect(body.sampleCount).toBe(2);
  });

  it("keeps the metrics missing without a measurement", () => {
    const body = calculateBodyAnalytics({
      measurements: [],
      heightCm: 175,
      targetWeightKg: 72,
      expectedDays: 30,
    });

    expect(body.currentWeightKg).toBeNull();
    expect(body.weightChangeKg).toBeNull();
    expect(body.bmi).toBeNull();
    expect(body.dataCompleteness).toBe(0);
    expect(body.weightSeries.points).toEqual([]);
  });

  it("computes the completeness of the period", () => {
    const body = calculateBodyAnalytics({
      measurements: [
        measurement("2026-11-01", 78.4),
        measurement("2026-11-02", 78.2),
      ],
      heightCm: 175,
      targetWeightKg: 72,
      expectedDays: 10,
    });

    expect(body.dataCompleteness).toBeCloseTo(0.2);
  });

  it("builds the series of the weight", () => {
    const body = calculateBodyAnalytics({
      measurements: [
        measurement("2026-11-01", 78.4),
        measurement("2026-11-02", 78.2),
      ],
      heightCm: 175,
      targetWeightKg: null,
      expectedDays: 2,
    });

    expect(body.weightSeries.points).toEqual([
      { timestamp: "2026-11-01", value: 78.4 },
      { timestamp: "2026-11-02", value: 78.2 },
    ]);
    expect(body.weightMovingAverageSeries.points).toHaveLength(2);
  });

  it("builds the series of the body mass index", () => {
    const body = calculateBodyAnalytics({
      measurements: [
        measurement("2026-11-01", 78.4),
        measurement("2026-11-02", 78.2),
      ],
      heightCm: 175,
      targetWeightKg: null,
      expectedDays: 2,
    });

    expect(body.bmiSeries.id).toBe("body.bmi");
    expect(body.bmiSeries.unit).toBe("kg/m²");
    expect(body.bmiSeries.points).toHaveLength(2);
    expect(body.bmiSeries.points[0]?.value).toBeCloseTo(25.6, 2);
  });

  it("leaves the series of the body mass index empty without a height", () => {
    const body = calculateBodyAnalytics({
      measurements: [measurement("2026-11-01", 78.4)],
      heightCm: null,
      targetWeightKg: null,
      expectedDays: 1,
    });

    expect(body.bmiSeries.points).toEqual([]);
  });
});

describe("the confidence of a body analysis", () => {
  it("is high with many measurements and a complete period", () => {
    expect(confidenceForCompleteness(0.8, 10)).toBe("high");
  });

  it("is medium with a few measurements", () => {
    expect(confidenceForCompleteness(0.2, 4)).toBe("medium");
  });

  it("is low with a single measurement", () => {
    expect(confidenceForCompleteness(0.03, 1)).toBe("low");
  });
});

describe("the trend of the weight", () => {
  it("reports a downward trend", () => {
    const trend = buildWeightTrend([77.5, 77.0], [78.4, 78.0]);

    expect(trend.direction).toBe("down");
  });

  it("reports insufficient data with a single measurement", () => {
    const trend = buildWeightTrend([77.5], [78.4, 78.0]);

    expect(trend.direction).toBe("insufficient_data");
  });
});
