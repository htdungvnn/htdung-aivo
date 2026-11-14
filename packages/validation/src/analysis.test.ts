import { describe, expect, it } from "vitest";

import {
  analysisQuerySchema,
  analysisTimezoneSchema,
  bodyMeasurementInputSchema,
  MAX_ANALYSIS_RANGE_DAYS,
} from "./analysis";

describe("the analysis query", () => {
  it("accepts a period and a timezone", () => {
    const parsed = analysisQuerySchema.safeParse({
      period: "30d",
      tz: "Asia/Ho_Chi_Minh",
    });

    expect(parsed.success).toBe(true);
  });

  it("accepts an empty query", () => {
    expect(analysisQuerySchema.safeParse({}).success).toBe(true);
  });

  it("accepts an explicit range", () => {
    const parsed = analysisQuerySchema.safeParse({
      from: "2026-11-01",
      to: "2026-11-13",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects an unknown period", () => {
    expect(analysisQuerySchema.safeParse({ period: "2w" }).success).toBe(false);
  });

  it("rejects a range whose end is before its start", () => {
    const parsed = analysisQuerySchema.safeParse({
      from: "2026-11-13",
      to: "2026-11-01",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects a range that is longer than the maximum", () => {
    const parsed = analysisQuerySchema.safeParse({
      from: "2024-01-01",
      to: "2026-11-01",
    });

    expect(parsed.success).toBe(false);
    expect(MAX_ANALYSIS_RANGE_DAYS).toBeGreaterThan(0);
  });

  it("rejects a half of a range", () => {
    expect(analysisQuerySchema.safeParse({ from: "2026-11-01" }).success).toBe(
      false,
    );
  });

  it("rejects a date that is not in the YYYY-MM-DD format", () => {
    expect(
      analysisQuerySchema.safeParse({ from: "01/11/2026", to: "13/11/2026" })
        .success,
    ).toBe(false);
  });
});

describe("the analysis timezone", () => {
  it("accepts an IANA timezone name", () => {
    expect(analysisTimezoneSchema.safeParse("Asia/Ho_Chi_Minh").success).toBe(
      true,
    );
  });

  it("rejects an unknown timezone", () => {
    expect(analysisTimezoneSchema.safeParse("Mars/Olympus_Mons").success).toBe(
      false,
    );
  });

  it("rejects an empty timezone", () => {
    expect(analysisTimezoneSchema.safeParse("").success).toBe(false);
  });
});

describe("the body measurement", () => {
  it("accepts a valid measurement", () => {
    const parsed = bodyMeasurementInputSchema.safeParse({
      weightKg: 76.8,
      measuredAt: "2026-11-14T02:00:00.000Z",
    });

    expect(parsed.success).toBe(true);
  });

  it("accepts the optional measurements", () => {
    const parsed = bodyMeasurementInputSchema.safeParse({
      weightKg: 76.8,
      measuredAt: "2026-11-14T02:00:00.000Z",
      bodyFatPercent: 18.4,
      waistCm: 82,
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects a weight below the plausible range", () => {
    const parsed = bodyMeasurementInputSchema.safeParse({
      weightKg: 5,
      measuredAt: "2026-11-14T02:00:00.000Z",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects a weight above the plausible range", () => {
    const parsed = bodyMeasurementInputSchema.safeParse({
      weightKg: 900,
      measuredAt: "2026-11-14T02:00:00.000Z",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects a moment without an offset", () => {
    const parsed = bodyMeasurementInputSchema.safeParse({
      weightKg: 76.8,
      measuredAt: "2026-11-14T02:00:00",
    });

    expect(parsed.success).toBe(false);
  });
});
