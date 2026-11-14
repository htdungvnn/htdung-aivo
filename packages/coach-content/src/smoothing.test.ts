import { describe, expect, it } from "vitest";

import { createLandmarkSmoother, createSmoother } from "./smoothing";

describe("the scalar smoother", () => {
  it("takes the first value as is", () => {
    const smoother = createSmoother(0.3);

    expect(smoother.push(10)).toBe(10);
  });

  it("blends the following values with the previous one", () => {
    const smoother = createSmoother(0.3);

    smoother.push(0);
    const smoothed = smoother.push(10);

    expect(smoothed).toBeCloseTo(3, 5);
  });

  it("reduces the amplitude of a jitter", () => {
    const smoother = createSmoother(0.3);
    const readings = [0, 10, 0, 10, 0, 10, 0, 10];
    const smoothed = readings.map((reading) => smoother.push(reading));

    const rawAmplitude = Math.max(...readings) - Math.min(...readings);
    const smoothedAmplitude =
      Math.max(...smoothed) - Math.min(...smoothed);

    expect(smoothedAmplitude).toBeLessThan(rawAmplitude);
  });

  it("forgets its history on reset", () => {
    const smoother = createSmoother(0.3);

    smoother.push(10);
    smoother.reset();

    expect(smoother.push(5)).toBe(5);
    expect(smoother.value).toBe(5);
  });
});

describe("the landmark smoother", () => {
  it("smooths every coordinate on its own", () => {
    const smoother = createLandmarkSmoother(0.3);

    smoother.push({ x: 0, y: 0, z: 0 });
    const smoothed = smoother.push({ x: 10, y: 20, z: 30 });

    expect(smoothed.x).toBeCloseTo(3, 5);
    expect(smoothed.y).toBeCloseTo(6, 5);
    expect(smoothed.z).toBeCloseTo(9, 5);
  });

  it("carries the visibility over untouched", () => {
    const smoother = createLandmarkSmoother(0.3);

    const smoothed = smoother.push({ x: 0, y: 0, visibility: 0.42 });

    expect(smoothed.visibility).toBe(0.42);
  });

  it("omits the optional coordinates that the frame does not carry", () => {
    const smoother = createLandmarkSmoother(0.3);

    const smoothed = smoother.push({ x: 0, y: 0 });

    expect("z" in smoothed).toBe(false);
    expect("visibility" in smoothed).toBe(false);
  });
});
