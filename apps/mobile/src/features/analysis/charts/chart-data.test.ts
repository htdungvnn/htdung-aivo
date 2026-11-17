import { describe, expect, it } from "vitest";

import type { ChartSeries } from "@aivo/types";

import {
  pivotSeries,
  shortDateLabel,
  slotOf,
  yAxisLabel,
  yDomainOf,
} from "./chart-data";

/**
 * A series with a fixed shape, so a test only has to describe the values it
 * cares about.
 */
function series(
  id: string,
  points: { timestamp: string; value: number | null }[],
): ChartSeries {
  return { id, label: id, unit: "kg", points };
}

describe("pivotSeries", () => {
  it("aligns the points of every series on their date", () => {
    const result = pivotSeries([
      series("weight", [
        { timestamp: "2026-11-01", value: 70 },
        { timestamp: "2026-11-02", value: 69.5 },
      ]),
      series("average", [
        { timestamp: "2026-11-02", value: 69.8 },
        { timestamp: "2026-11-03", value: 69.6 },
      ]),
    ]);

    expect(result.rows).toEqual([
      { date: "2026-11-01", s0: 70, s1: null },
      { date: "2026-11-02", s0: 69.5, s1: 69.8 },
      { date: "2026-11-03", s0: null, s1: 69.6 },
    ]);
  });

  it("keeps a missing measurement as a gap instead of a zero", () => {
    const result = pivotSeries([
      series("weight", [
        { timestamp: "2026-11-01", value: 70 },
        { timestamp: "2026-11-02", value: null },
      ]),
    ]);

    expect(result.rows[1]?.s0).toBeNull();
  });

  it("returns no rows when there is no measurement at all", () => {
    const result = pivotSeries([series("weight", [])]);

    expect(result.rows).toEqual([]);
  });

  it("keeps the id of every series next to its slot", () => {
    const result = pivotSeries([
      series("weight", [{ timestamp: "2026-11-01", value: 70 }]),
      series("average", [{ timestamp: "2026-11-01", value: 69.8 }]),
    ]);

    expect(result.slots.slots).toEqual([slotOf(0), slotOf(1)]);
    expect(result.slots.ids).toEqual(["weight", "average"]);
  });
});

describe("shortDateLabel", () => {
  it("shows the day and the month of a date", () => {
    expect(shortDateLabel("vi", "2026-11-07")).toBe("07/11");
  });

  it("shows the month first in English", () => {
    expect(shortDateLabel("en", "2026-11-07")).toBe("11/07");
  });

  it("returns the value itself when it is not a date", () => {
    expect(shortDateLabel("vi", "today")).toBe("today");
  });
});

describe("yAxisLabel", () => {
  /** The ticks the chart library draws: the "nice" steps of d3. */
  const D3_TICKS: Record<string, number[]> = {
    weight: [84, 84.5, 85, 85.5, 86],
    sessions: [0, 0.2, 0.4, 0.6, 0.8, 1],
    calories: [1500, 1600, 1700, 1800, 1900, 2000],
  };

  it.each([
    ["weight", [84, 86] as [number, number]],
    ["sessions", [0, 1] as [number, number]],
    ["calories", [1500, 2000] as [number, number]],
  ])("never prints the same label twice on the %s axis", (name, domain) => {
    const labels = D3_TICKS[name]!.map((tick) =>
      yAxisLabel("vi", tick, domain, 4),
    );

    expect(new Set(labels).size).toBe(labels.length);
  });

  it("keeps whole numbers whole", () => {
    expect(yAxisLabel("vi", 1600, [1500, 2000], 4)).toBe("1.600");
  });

  it("writes the decimal of a half step with the separator of the locale", () => {
    expect(yAxisLabel("vi", 84.5, [84, 86], 4)).toBe("84,5");
    expect(yAxisLabel("en", 84.5, [84, 86], 4)).toBe("84.5");
  });
});

describe("yDomainOf", () => {
  it("covers the lowest and the highest value of the series", () => {
    const domain = yDomainOf([
      series("weight", [
        { timestamp: "2026-11-01", value: 70 },
        { timestamp: "2026-11-02", value: 68.5 },
      ]),
    ]);

    expect(domain).toEqual([68.5, 70]);
  });

  it("ignores the days without a measurement", () => {
    const domain = yDomainOf([
      series("weight", [
        { timestamp: "2026-11-01", value: 70 },
        { timestamp: "2026-11-02", value: null },
        { timestamp: "2026-11-03", value: 69 },
      ]),
    ]);

    expect(domain).toEqual([69, 70]);
  });

  it("keeps a small band around a flat series", () => {
    const domain = yDomainOf([
      series("weight", [{ timestamp: "2026-11-01", value: 70 }]),
    ]);

    expect(domain).toEqual([69, 71]);
  });

  it("never reaches below zero for a series that cannot be negative", () => {
    // A week without a workout is a flat series of zeros. Its band used to
    // reach -1, so the axis of the activity chart printed a negative count.
    const domain = yDomainOf([
      series("sessions", [
        { timestamp: "2026-11-01", value: 0 },
        { timestamp: "2026-11-02", value: 0 },
      ]),
    ]);

    expect(domain).toEqual([0, 1]);
  });

  it("has no bounds when there is no value at all", () => {
    const domain = yDomainOf([
      series("weight", [{ timestamp: "2026-11-01", value: null }]),
    ]);

    expect(domain).toBeUndefined();
  });
});
