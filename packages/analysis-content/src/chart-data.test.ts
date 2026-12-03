import { describe, expect, it } from "vitest";

import type { ChartSeries } from "@aivo/types";

import { alignSeries, fillOf, tickStepOf, yDomainOf, yAxisLabel } from "./chart-data";

describe("the alignment of the series", () => {
  it("aligns the points of every series on their date", () => {
    const series: ChartSeries[] = [
      {
        id: "weight",
        labelKey: "engineCopy.series.weight",
        unit: "kg",
        points: [
          { timestamp: "2026-12-01", value: 80 },
          { timestamp: "2026-12-03", value: 79.5 },
        ],
      },
      {
        id: "calories",
        labelKey: "engineCopy.series.calories",
        unit: "kcal",
        points: [{ timestamp: "2026-12-02", value: 2000 }],
      },
    ];

    expect(alignSeries(series)).toEqual([
      {
        date: "2026-12-01",
        values: [
          { id: "weight", value: 80 },
          { id: "calories", value: null },
        ],
      },
      {
        date: "2026-12-02",
        values: [
          { id: "weight", value: null },
          { id: "calories", value: 2000 },
        ],
      },
      {
        date: "2026-12-03",
        values: [
          { id: "weight", value: 79.5 },
          { id: "calories", value: null },
        ],
      },
    ]);
  });

  it("keeps the order of the days even when the series arrive unordered", () => {
    const series: ChartSeries[] = [
      {
        id: "weight",
        labelKey: "engineCopy.series.weight",
        unit: "kg",
        points: [
          { timestamp: "2026-12-03", value: 79.5 },
          { timestamp: "2026-12-01", value: 80 },
        ],
      },
    ];

    expect(alignSeries(series).map((day) => day.date)).toEqual([
      "2026-12-01",
      "2026-12-03",
    ]);
  });
});

describe("the domain of the vertical axis", () => {
  it("is missing when no series carries a value", () => {
    expect(
      yDomainOf([
        { id: "weight", labelKey: "k", unit: "kg", points: [] },
      ]),
    ).toBeUndefined();
  });

  it("keeps a zero floor for a series that never goes below zero", () => {
    const domain = yDomainOf([
      {
        id: "minutes",
        labelKey: "k",
        unit: "min",
        points: [{ timestamp: "2026-12-01", value: 30 }],
      },
    ]);

    expect(domain).toEqual([29, 31]);
  });

  it("follows the data when it goes below zero", () => {
    const domain = yDomainOf([
      {
        id: "change",
        labelKey: "k",
        unit: "kg",
        points: [{ timestamp: "2026-12-01", value: -2 }],
      },
    ]);

    // A flat series keeps a band of one around its only value.
    expect(domain).toEqual([-3, -1]);
  });
});

describe("the step of the ticks", () => {
  it("is one when the range is zero", () => {
    expect(tickStepOf([10, 10], 4)).toBe(1);
  });

  it("sits on a nice step", () => {
    expect(tickStepOf([0, 100], 4)).toBe(20);
    expect(tickStepOf([0, 10], 4)).toBe(2);
    expect(tickStepOf([0, 1], 4)).toBe(0.2);
  });
});

describe("the label of a tick", () => {
  it("keeps the decimals the step needs", () => {
    expect(yAxisLabel("en", 85.5, [85, 86], 2)).toBe("85.5");
  });
});

describe("the fill of a track", () => {
  it("bounds the progress to what a track can draw", () => {
    expect(fillOf(1.4)).toBe(1);
    expect(fillOf(-0.2)).toBe(0);
    expect(fillOf(0.5)).toBe(0.5);
  });

  it("keeps a missing progress missing", () => {
    expect(fillOf(null)).toBeNull();
    expect(fillOf(undefined)).toBeNull();
    expect(fillOf(Number.NaN)).toBeNull();
  });
});
