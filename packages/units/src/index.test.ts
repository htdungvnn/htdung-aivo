import { describe, expect, it } from "vitest";

import {
  formatHeight,
  formatWeight,
  parseHeightInput,
  parseWeightInput,
  round,
  toCentimeters,
  toInches,
  toKilograms,
  toPounds,
} from "./index";

describe("length conversion", () => {
  it("converts centimeters to inches", () => {
    expect(round(toInches(172), 2)).toBe(67.72);
  });

  it("converts inches to centimeters", () => {
    expect(round(toCentimeters(67.72), 1)).toBe(172.0);
  });

  it("round trips through both systems", () => {
    const inches = round(toInches(180), 2);
    expect(round(toCentimeters(inches), 1)).toBe(180);
  });
});

describe("weight conversion", () => {
  it("converts kilograms to pounds", () => {
    expect(round(toPounds(78), 2)).toBe(171.96);
  });

  it("converts pounds to kilograms", () => {
    expect(round(toKilograms(171.96), 2)).toBe(78.0);
  });
});

describe("formatHeight", () => {
  it("formats metric heights", () => {
    expect(formatHeight(172, "METRIC")).toBe("172 cm");
  });

  it("formats imperial heights as feet and inches", () => {
    expect(formatHeight(172, "IMPERIAL")).toBe(`5'8"`);
  });
});

describe("formatWeight", () => {
  it("formats metric weights", () => {
    expect(formatWeight(78, "METRIC")).toBe("78 kg");
  });

  it("formats imperial weights", () => {
    expect(formatWeight(78, "IMPERIAL")).toBe("172 lb");
  });
});

describe("parseHeightInput", () => {
  it("parses a metric height", () => {
    expect(parseHeightInput("172", "METRIC")).toBe(172);
  });

  it("parses an imperial height into centimeters", () => {
    expect(parseHeightInput("67", "IMPERIAL")).toBe(170.2);
  });

  it("accepts a comma as the decimal separator", () => {
    expect(parseWeightInput("78,5", "METRIC")).toBe(78.5);
  });

  it("rejects an empty value", () => {
    expect(parseHeightInput("   ", "METRIC")).toBeNull();
  });

  it("rejects a non numeric value", () => {
    expect(parseWeightInput("abc", "METRIC")).toBeNull();
  });
});
