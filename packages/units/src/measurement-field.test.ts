import { describe, expect, it } from "vitest";

import { measurementField } from "./index";

describe("the field of a measurement", () => {
  it("keeps the metric values as they are", () => {
    const height = measurementField("HEIGHT", "METRIC");

    expect(height.unit).toBe("cm");
    expect(height.min).toBe(100);
    expect(height.max).toBe(250);
    expect(height.typical).toBe(165);
    expect(height.toDisplay(172)).toBe(172);
    expect(height.fromDisplay(172)).toBe(172);
  });

  it("shows a height in inches and stores it in centimeters", () => {
    const height = measurementField("HEIGHT", "IMPERIAL");

    expect(height.unit).toBe("in");
    // 100 cm to 250 cm, in whole inches.
    expect(height.min).toBe(40);
    expect(height.max).toBe(98);
    expect(height.typical).toBe(65);
    expect(height.toDisplay(172)).toBe(68);
    expect(height.fromDisplay(68)).toBe(172.7);
  });

  it("shows a weight in pounds and stores it in kilograms", () => {
    const weight = measurementField("WEIGHT", "IMPERIAL");

    expect(weight.unit).toBe("lb");
    expect(weight.min).toBe(67);
    expect(weight.max).toBe(661);
    expect(weight.typical).toBe(132);
    expect(weight.toDisplay(60)).toBe(132);
    // 150 lb is never stored as 150 kg.
    expect(weight.fromDisplay(150)).toBe(68.04);
  });

  it("round-trips a stored value without drifting", () => {
    const weight = measurementField("WEIGHT", "IMPERIAL");

    const stored = weight.fromDisplay(weight.toDisplay(68.04));

    expect(stored).toBe(68.04);
  });
});
