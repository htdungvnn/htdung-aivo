import { describe, expect, it } from "vitest";

import {
  AIVO_LANDING_MARK_COUNTER,
  AIVO_LANDING_MARK_PATH,
  AIVO_LANDING_MARK_RADIUS,
  AIVO_LANDING_MARK_SIZE,
  AIVO_LANDING_MARK_VIEW_BOX,
} from "./index";

/**
 * The mark of the landing page.
 *
 * The landing page carries its own lockup: a squircle badge with a geometric
 * glyph. The geometry lives in the theme package, so the Web app and any
 * other renderer draw the same shape.
 */
describe("the mark of the landing page", () => {
  it("draws the badge in a sixty unit space", () => {
    expect(AIVO_LANDING_MARK_VIEW_BOX).toBe("0 0 60 60");
    expect(AIVO_LANDING_MARK_SIZE).toEqual([60, 60]);
  });

  it("keeps the badge a squircle", () => {
    // A soft square: three tenths of the width, so the shape stays the same
    // at every size.
    expect(AIVO_LANDING_MARK_RADIUS).toBe(18);
  });

  it("draws the glyph and its counter", () => {
    expect(AIVO_LANDING_MARK_PATH.length).toBeGreaterThan(50);
    expect(AIVO_LANDING_MARK_COUNTER).toContain("30 25");
  });
});
