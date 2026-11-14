import { describe, expect, it } from "vitest";

import {
  average,
  calculateDataCompleteness,
  calculatePercentageChange,
  confidenceForSamples,
  detectTrend,
} from "./trends";

const CONFIG = {
  metricId: "body.weight",
  minimumSamples: 2,
  minimumAbsoluteChange: 0.1,
};

describe("the average of a series", () => {
  it("averages the values", () => {
    expect(average([1, 2, 3])).toBe(2);
  });

  it("returns null for an empty series", () => {
    expect(average([])).toBeNull();
  });
});

describe("the relative change", () => {
  it("computes the change in percent", () => {
    expect(calculatePercentageChange(110, 100)).toBeCloseTo(10);
  });

  it("computes a negative change", () => {
    expect(calculatePercentageChange(90, 100)).toBeCloseTo(-10);
  });

  it("returns null when the previous value is zero", () => {
    expect(calculatePercentageChange(3, 0)).toBeNull();
  });
});

describe("the completeness of the data", () => {
  it("computes the share of the observed days", () => {
    expect(calculateDataCompleteness(12, 30)).toBeCloseTo(0.4);
  });

  it("never exceeds one", () => {
    expect(calculateDataCompleteness(40, 30)).toBe(1);
  });

  it("is zero when there is no expected day", () => {
    expect(calculateDataCompleteness(0, 0)).toBe(0);
  });
});

describe("the confidence of a comparison", () => {
  it("is high with many samples", () => {
    expect(confidenceForSamples(7)).toBe("high");
  });

  it("is medium with a few samples", () => {
    expect(confidenceForSamples(3)).toBe("medium");
  });

  it("is low with one sample", () => {
    expect(confidenceForSamples(1)).toBe("low");
  });
});

describe("the trend of a metric", () => {
  it("reports a downward trend", () => {
    const trend = detectTrend(CONFIG, [77.5, 77.0], [78.4, 78.0]);

    expect(trend.direction).toBe("down");
    expect(trend.absoluteChange).toBeLessThan(0);
    expect(trend.sampleCount).toBe(2);
  });

  it("reports an upward trend", () => {
    const trend = detectTrend(CONFIG, [79.5, 80.0], [78.4, 78.0]);

    expect(trend.direction).toBe("up");
  });

  it("reports a stable trend for a change that is too small", () => {
    const trend = detectTrend(CONFIG, [78.05, 78.0], [78.0, 78.1]);

    expect(trend.direction).toBe("stable");
  });

  it("reports insufficient data without samples", () => {
    const trend = detectTrend(CONFIG, [], [78.4]);

    expect(trend.direction).toBe("insufficient_data");
    expect(trend.confidence).toBe("low");
  });

  it("reports insufficient data when a period has too few samples", () => {
    const trend = detectTrend(CONFIG, [77.0], [78.4, 78.0]);

    expect(trend.direction).toBe("insufficient_data");
  });

  it("never reports a percentage against a zero", () => {
    const trend = detectTrend(CONFIG, [3, 4], [0, 0]);

    expect(trend.percentageChange).toBeUndefined();
    expect(trend.absoluteChange).toBe(3.5);
  });
});
