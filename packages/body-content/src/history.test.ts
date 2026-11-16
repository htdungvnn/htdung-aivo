import { describe, expect, it } from "vitest";

import type { BodyMeasurement } from "@aivo/types";

import {
  changeSinceLast,
  changeSinceLastLabel,
  historyRows,
  isPlausibleWeight,
  localDayKey,
  measuredAtLabel,
  measurementMoment,
  weightLabel,
} from "./history";

describe("the history of the weight", () => {
  const measurements: BodyMeasurement[] = [
    {
      id: "one",
      weightKg: 80,
      bodyFatPercent: null,
      waistCm: null,
      measuredAt: "2026-11-01T02:00:00.000Z",
      createdAt: "2026-11-01T02:00:00.000Z",
    },
    {
      id: "two",
      weightKg: 79,
      bodyFatPercent: null,
      waistCm: null,
      measuredAt: "2026-11-08T02:00:00.000Z",
      createdAt: "2026-11-08T02:00:00.000Z",
    },
  ];

  it("reads the history from the newest to the oldest", () => {
    expect(historyRows(measurements).map((row) => row.id)).toEqual([
      "two",
      "one",
    ]);
  });

  it("does not change the order of the measurements it is given", () => {
    historyRows(measurements);

    expect(measurements.map((row) => row.id)).toEqual(["one", "two"]);
  });

  it("computes the change since the last measurement", () => {
    expect(changeSinceLast(measurements)).toBeCloseTo(-1);
  });

  it("has no change when there is a single measurement", () => {
    expect(changeSinceLast(measurements.slice(0, 1))).toBeNull();
  });

  it("writes the sign of the change out", () => {
    expect(changeSinceLastLabel("en", measurements)).toBe("-1.0");
  });

  it("accepts a plausible weight", () => {
    expect(isPlausibleWeight(76.8)).toBe(true);
  });

  it("refuses an implausible weight", () => {
    expect(isPlausibleWeight(5)).toBe(false);
    expect(isPlausibleWeight(900)).toBe(false);
  });

  it("formats a weight with its unit", () => {
    expect(weightLabel("en", measurements[0]!)).toBe("80.0 kg");
  });

  it("builds a local day key", () => {
    expect(localDayKey(new Date(2026, 10, 16))).toBe("2026-11-16");
  });

  it("builds a moment with an offset", () => {
    expect(measurementMoment(new Date("2026-11-16T02:00:00.000Z"))).toBe(
      "2026-11-16T02:00:00.000Z",
    );
  });

  it("renders a measurement moment in the timezone of the reader", () => {
    expect(measuredAtLabel("en", "2026-11-16T02:00:00.000Z")).not.toBe("");
  });
});
