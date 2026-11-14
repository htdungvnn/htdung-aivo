import { describe, expect, it } from "vitest";

import { calculateAngle, distance, midpoint, normalizedLateralOffset, tiltFromVertical } from "./geometry";

describe("the angle between three points", () => {
  it("returns 90 degrees for a right angle", () => {
    const angle = calculateAngle(
      { x: 1, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 1 },
    );

    expect(angle).toBeCloseTo(90, 5);
  });

  it("returns 180 degrees for a straight line", () => {
    const angle = calculateAngle(
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    );

    expect(angle).toBeCloseTo(180, 5);
  });

  it("returns 0 degrees for a folded joint", () => {
    const angle = calculateAngle(
      { x: 1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    );

    expect(angle).toBeCloseTo(0, 5);
  });

  it("returns 0 for a degenerate joint instead of NaN", () => {
    const angle = calculateAngle(
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    );

    expect(angle).toBe(0);
    expect(Number.isNaN(angle)).toBe(false);
  });
});

describe("the distance between two points", () => {
  it("returns the euclidean distance", () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it("returns 0 for the same point", () => {
    expect(distance({ x: 2, y: 2 }, { x: 2, y: 2 })).toBe(0);
  });
});

describe("the midpoint between two points", () => {
  it("returns the middle of the segment", () => {
    const middle = midpoint({ x: 0, y: 0 }, { x: 4, y: 2 });

    expect(middle.x).toBe(2);
    expect(middle.y).toBe(1);
  });
});

describe("the tilt of a segment", () => {
  it("returns 0 for a vertical segment", () => {
    expect(tiltFromVertical({ x: 0, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(0, 5);
  });

  it("returns a positive angle for a segment leaning to the right", () => {
    expect(tiltFromVertical({ x: 0, y: 0 }, { x: 1, y: 1 })).toBeGreaterThan(0);
  });

  it("returns a negative angle for a segment leaning to the left", () => {
    expect(tiltFromVertical({ x: 0, y: 0 }, { x: -1, y: 1 })).toBeLessThan(0);
  });

  it("returns 0 for a degenerate segment", () => {
    expect(tiltFromVertical({ x: 1, y: 1 }, { x: 1, y: 1 })).toBe(0);
  });
});

describe("the lateral offset of a point", () => {
  it("returns 0 for a point on the axis", () => {
    const offset = normalizedLateralOffset(
      { x: 0, y: 1 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 2 },
    );

    expect(offset).toBeCloseTo(0, 5);
  });

  it("returns a positive offset for a point to the right of the axis", () => {
    const offset = normalizedLateralOffset(
      { x: 0.5, y: 1 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 2 },
    );

    expect(offset).toBeGreaterThan(0);
  });

  it("returns a negative offset for a point to the left of the axis", () => {
    const offset = normalizedLateralOffset(
      { x: -0.5, y: 1 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 2 },
    );

    expect(offset).toBeLessThan(0);
  });

  it("returns 0 for a degenerate axis", () => {
    const offset = normalizedLateralOffset(
      { x: 1, y: 1 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    );

    expect(offset).toBe(0);
  });
});
