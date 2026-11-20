import { describe, expect, it } from "vitest";

import {
  AIVO_BRAND_NAME,
  AIVO_MARK_PATH,
  AIVO_MARK_SIZE,
  AIVO_MARK_VIEW_BOX,
} from "./index";
import { readLoops } from "./mark-render";

/**
 * The mark of AIVO.
 *
 * The shape of the mark is the trace of the master file
 * `docs/features/branding/aivo-logo.png`, so the mark of the interface and the icon
 * of the home screen are the same shape.
 */
describe("the mark of AIVO", () => {
  it("draws the mark in an eighteen unit space", () => {
    expect(AIVO_MARK_VIEW_BOX).toBe("0 0 18 18");
    expect(AIVO_MARK_SIZE).toEqual([18, 18]);
  });

  it("traces the outline of the letterform", () => {
    const loops = readLoops(AIVO_MARK_PATH);

    // The outline of the shape and the counter of the letterform.
    expect(loops).toHaveLength(2);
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

  it("gives the counter of the letterform to the counter", () => {
    const loops = readLoops(AIVO_MARK_PATH);

    const counter = loops[1] ?? [];
    const outline = loops[0] ?? [];

    // The counter sits inside the outline.
    expect(counter.length).toBeGreaterThan(0);

    const counterLeft = Math.min(...counter.map((point) => point.x));
    const counterRight = Math.max(...counter.map((point) => point.x));
    const outlineLeft = Math.min(...outline.map((point) => point.x));
    const outlineRight = Math.max(...outline.map((point) => point.x));

    expect(counterLeft).toBeGreaterThan(outlineLeft);
    expect(counterRight).toBeLessThan(outlineRight);
  });

  it("names the brand in capitals", () => {
    expect(AIVO_BRAND_NAME).toBe("AIVO");
  });
});
