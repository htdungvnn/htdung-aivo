import { describe, expect, it } from "vitest";

import type { ChartSeries } from "@aivo/types";

import {
  pivotSeries,
  shortDateLabel,
  slotOf,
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

  it("has no bounds when there is no value at all", () => {
    const domain = yDomainOf([
      series("weight", [{ timestamp: "2026-11-01", value: null }]),
    ]);

    expect(domain).toBeUndefined();
  });
});
