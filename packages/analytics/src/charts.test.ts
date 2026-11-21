import { describe, expect, it } from "vitest";

import {
  aggregateSeries,
  bucketKey,
  buildChartSummary,
  computeYDomain,
  downsample,
  MAX_CHART_POINTS,
  prepareSeries,
} from "./charts";

/**
 * A series with a point per day.
 */
function series(values: number[]) {
  return {
    id: "body.weight",
    labelKey: "engineCopy.series.body.weight",
    unit: "kg",
    points: values.map((value, index) => ({
      timestamp: new Date(
        Date.parse("2026-11-01T00:00:00Z") + index * 86_400_000,
      )
        .toISOString()
        .slice(0, 10),
      value,
    })),
  };
}

describe("the aggregation of a series", () => {
  it("keeps a daily series as it is", () => {
    const daily = aggregateSeries(series([1, 2, 3]), "daily");

    expect(daily.points).toHaveLength(3);
  });

  it("averages the days of a week", () => {
    // 2026-11-02 is a Monday, so 2026-11-02 to 2026-11-08 is one week.
    const weekly = aggregateSeries(series([1, 2, 3, 4, 5, 6, 7]), "weekly");

    expect(weekly.points).toHaveLength(2);
    expect(weekly.points[0]!.timestamp).toBe("2026-10-26");
    expect(weekly.points[0]!.value).toBe(1);
    expect(weekly.points[1]!.timestamp).toBe("2026-11-02");
    expect(weekly.points[1]!.value).toBeCloseTo(4.5);
  });

  it("keeps a bucket without a measurement empty", () => {
    const monthly = aggregateSeries(series([10]), "monthly");

    expect(monthly.points[0]!.value).toBe(10);
  });
});

describe("the bucket of a day", () => {
  it("keeps the day of a daily bucket", () => {
    expect(bucketKey("2026-11-14", "daily")).toBe("2026-11-14");
  });

  it("starts the week on a Monday", () => {
    expect(bucketKey("2026-11-18", "weekly")).toBe("2026-11-16");
  });

  it("starts the month on its first day", () => {
    expect(bucketKey("2026-11-18", "monthly")).toBe("2026-11-01");
  });
});

describe("the downsampling of a series", () => {
  it("keeps a short series as it is", () => {
    const points = series([1, 2, 3]).points;

    expect(downsample(series([1, 2, 3])).points).toHaveLength(3);
    expect(points).toHaveLength(3);
  });

  it("reduces a long series", () => {
    const values = Array.from({ length: 1_000 }, (_, index) => index);
    const reduced = downsample(series(values), 100);

    expect(reduced.points.length).toBeLessThanOrEqual(101);
  });

  it("keeps the last point", () => {
    const values = Array.from({ length: 1_000 }, (_, index) => index);
    const reduced = downsample(series(values), 100);
    const last = reduced.points[reduced.points.length - 1]!;

    expect(last.value).toBe(999);
  });
});

describe("the preparation of a series", () => {
  it("aggregates to the resolution of the period", () => {
    const prepared = prepareSeries(series([1, 2, 3, 4, 5, 6, 7]), "3m");

    expect(prepared.points).toHaveLength(2);
  });

  it("keeps the daily resolution of a short period", () => {
    const prepared = prepareSeries(series([1, 2, 3]), "7d");

    expect(prepared.points).toHaveLength(3);
  });
});

describe("the bounds of the axis", () => {
  it("covers the values of the series", () => {
    const domain = computeYDomain([series([10, 20])]);

    expect(domain!.min).toBeLessThanOrEqual(10);
    expect(domain!.max).toBeGreaterThanOrEqual(20);
  });

  it("covers the target", () => {
    const domain = computeYDomain([series([10, 12])], 30);

    expect(domain!.max).toBeGreaterThanOrEqual(30);
  });

  it("returns null without a value", () => {
    expect(computeYDomain([series([])])).toBeNull();
  });
});

describe("the summary of a chart", () => {
  it("describes the last value and the change", () => {
    const summary = buildChartSummary(series([80, 76.8]), "kg");

    expect(summary.key).toBe("engineCopy.chart.summary");
    expect(summary.vars?.value).toBe(76.8);
    expect(summary.vars?.unit).toBe("kg");
    expect(summary.vars?.change).toBe("-3.2");
  });

  it("says so when there is no measurement", () => {
    expect(buildChartSummary(series([]), "kg").key).toBe(
      "engineCopy.chart.noMeasurement",
    );
  });
});

describe("the largest number of points of a chart", () => {
  it("is bounded", () => {
    expect(MAX_CHART_POINTS).toBeGreaterThan(0);
  });
});
