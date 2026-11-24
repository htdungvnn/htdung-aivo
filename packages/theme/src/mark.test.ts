import { describe, expect, it } from "vitest";

import {
  AIVO_BADGE_RADIUS,
  AIVO_BRAND_NAME,
  AIVO_MARK_PATH,
  AIVO_MARK_SIZE,
  AIVO_MARK_TIGHT_BOX,
  AIVO_MARK_TIGHT_VIEW_BOX,
  AIVO_MARK_VIEW_BOX,
} from "./index";
import { readLoops } from "./mark-render";

/**
 * The mark of AIVO.
 *
 * The shape of the mark is the geometric "A" of the brand: a sharp delta
 * peak that falls into a clean arch. The mark of the interface and the icon
 * of the home screen are the same shape, because both are drawn from this
 * geometry.
 */
describe("the mark of AIVO", () => {
  it("draws the mark in a sixty unit space", () => {
    expect(AIVO_MARK_VIEW_BOX).toBe("0 0 60 60");
    expect(AIVO_MARK_SIZE).toEqual([60, 60]);
  });

  it("traces the outline of the mark", () => {
    const loops = readLoops(AIVO_MARK_PATH);

    // The mark is a solid silhouette, so it is a single loop.
    expect(loops).toHaveLength(1);
  });

  it("keeps the mark inside the view box", () => {
    const [width, height] = AIVO_MARK_SIZE;

    for (const loop of readLoops(AIVO_MARK_PATH)) {
      for (const point of loop) {
        expect(point.x).toBeGreaterThanOrEqual(-0.5);
        expect(point.x).toBeLessThanOrEqual((width ?? 0) + 0.5);
        expect(point.y).toBeGreaterThanOrEqual(-0.5);
        expect(point.y).toBeLessThanOrEqual((height ?? 0) + 0.5);
      }
    }
  });

  it("keeps the mark centred in its view box", () => {
    const [width, height] = AIVO_MARK_SIZE;

    const points = readLoops(AIVO_MARK_PATH).flat();

    const left = Math.min(...points.map((point) => point.x));
    const right = Math.max(...points.map((point) => point.x));
    const top = Math.min(...points.map((point) => point.y));
    const bottom = Math.max(...points.map((point) => point.y));

    // The peak of the mark is on the middle of the width, so the mark sits
    // centred in the badge that holds it.
    const centerX = (left + right) / 2;

    expect(Math.abs(centerX - (width ?? 0) / 2)).toBeLessThan(1);
    expect(bottom).toBeLessThan((height ?? 0) - 12);
    expect(top).toBeGreaterThan(10);
  });

  it("gives the badge a soft square", () => {
    // The radius is three tenths of the badge, so the shape stays the same
    // at every size.
    expect(AIVO_BADGE_RADIUS).toBe(18);
  });

  it("gives the tight view box of the mark", () => {
    const [x, y, width, height] = AIVO_MARK_TIGHT_BOX;

    // The tight box holds the whole shape.
    const points = readLoops(AIVO_MARK_PATH).flat();

    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(x - 0.5);
      expect(point.x).toBeLessThanOrEqual(x + width + 0.5);
      expect(point.y).toBeGreaterThanOrEqual(y - 0.5);
      expect(point.y).toBeLessThanOrEqual(y + height + 0.5);
    }

    // And it is a real crop of the space of the mark, not a second shape.
    expect(AIVO_MARK_TIGHT_VIEW_BOX).toBe(`${x} ${y} ${width} ${height}`);
    expect(x + width).toBeLessThan(AIVO_MARK_SIZE[0]);
    expect(y + height).toBeLessThan(AIVO_MARK_SIZE[1]);
  });

  it("names the brand in capitals", () => {
    expect(AIVO_BRAND_NAME).toBe("AIVO");
  });
});
