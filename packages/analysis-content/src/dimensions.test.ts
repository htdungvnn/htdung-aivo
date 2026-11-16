import { describe, expect, it } from "vitest";

import {
  ANALYSIS_DIMENSIONS,
  dimensionKey,
  isAnalysisDimension,
  mobileDimensionKey,
} from "./dimensions";

describe("ANALYSIS_DIMENSIONS", () => {
  it("covers every dimension the API answers", () => {
    expect([...ANALYSIS_DIMENSIONS]).toEqual([
      "body",
      "nutrition",
      "workout",
      "movement",
      "recovery",
      "insights",
    ]);
  });
});

describe("isAnalysisDimension", () => {
  it("accepts a known dimension", () => {
    expect(isAnalysisDimension("body")).toBe(true);
    expect(isAnalysisDimension("insights")).toBe(true);
  });

  it("refuses an unknown dimension", () => {
    expect(isAnalysisDimension("goal")).toBe(false);
    expect(isAnalysisDimension("")).toBe(false);
  });

  it("refuses a value that is not a string", () => {
    expect(isAnalysisDimension(undefined)).toBe(false);
    expect(isAnalysisDimension(42)).toBe(false);
    expect(isAnalysisDimension(["body"])).toBe(false);
  });
});

describe("the keys of a dimension", () => {
  it("points at the section of the dimension", () => {
    expect(dimensionKey("body")).toBe("analysis.section.body");
    expect(dimensionKey("insights")).toBe("analysis.section.insights");
  });

  it("points at the mobile name of the dimension", () => {
    expect(mobileDimensionKey("recovery")).toBe("mobile.analysis.recovery");
  });
});
