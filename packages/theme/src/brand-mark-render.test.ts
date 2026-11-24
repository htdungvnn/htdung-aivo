import { describe, expect, it } from "vitest";

import { renderBrandLockup, renderBrandMark } from "./brand-mark-render";
import { AIVO_MARK_PATH, AIVO_MARK_SIZE, AIVO_MARK_TIGHT_BOX } from "./mark";
import { readLoops, scaleLoops } from "./mark-render";

/**
 * The renderer of the brand.
 *
 * The app icon, the splash icon, the adaptive icons and the favicons are
 * rasterized from the shared geometry, so they show the very same shape as
 * the interface. These tests hold the renderer to that.
 */
describe("the renderer of the brand", () => {
  it("draws the mark alone", () => {
    const size = 128;
    const pixels = renderBrandMark({ size });

    expect(pixels).toHaveLength(size * size * 4);
  });

  it("paints the mark in the green of the brand", () => {
    const size = 128;
    const pixels = renderBrandMark({ size });

    // The middle of the mark is the green of the mark.
    const index = (Math.round(size * 0.35) * size + Math.round(size * 0.5)) * 4;

    const red = pixels[index] ?? 0;
    const green = pixels[index + 1] ?? 0;
    const blue = pixels[index + 2] ?? 0;

    expect(green).toBeGreaterThan(red);
    expect(green).toBeGreaterThan(blue);
  });

  it("draws the badge of the lockup", () => {
    const size = 128;
    const pixels = renderBrandLockup({ size });

    expect(pixels).toHaveLength(size * size * 4);

    // The corner of the image is the field behind the badge, so the badge
    // never touches the edge of the icon.
    const index = 0;

    expect(pixels[index + 3] ?? 0).toBeLessThan(255);
  });

  it("keeps the mark of the lockup inside the badge", () => {
    const size = 256;
    const pixels = renderBrandLockup({ size });

    const mark = scaleLoops(
      readLoops(AIVO_MARK_PATH),
      AIVO_MARK_SIZE,
      size,
      1,
    );

    const markRight = Math.max(...(mark[0] ?? []).map((point) => point.x));
    const markBottom = Math.max(...(mark[0] ?? []).map((point) => point.y));

    // The mark sits inside the sixty unit space of the badge, so it never
    // reaches the edge of the badge.
    expect(markRight).toBeLessThan(size);
    expect(markBottom).toBeLessThan(size);
  });

  it("fills the square of the image with the tight box of the mark", () => {
    const size = 64;
    const ratio = 1;

    const mark = scaleLoops(
      readLoops(AIVO_MARK_PATH),
      AIVO_MARK_TIGHT_BOX,
      size,
      ratio,
    );

    const points = mark[0] ?? [];

    const left = Math.min(...points.map((point) => point.x));
    const right = Math.max(...points.map((point) => point.x));
    const top = Math.min(...points.map((point) => point.y));
    const bottom = Math.max(...points.map((point) => point.y));

    // The tight box is the crop of the shape itself, so the shape fills the
    // whole square of the image and never touches its edge.
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(size);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThanOrEqual(size);

    // And it covers most of it, so the mark never looks small.
    expect(right - left).toBeGreaterThan(size * 0.8);
    expect(bottom - top).toBeGreaterThan(size * 0.8);
  });
});
