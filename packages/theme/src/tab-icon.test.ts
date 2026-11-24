import { describe, expect, it } from "vitest";

import { AIVO_MARK_PATH, AIVO_MARK_SIZE } from "./mark";
import { readLoops, scaleLoops } from "./mark-render";
import { renderTabIcon } from "./tab-icon";

/**
 * The icon of the browser tab.
 *
 * The tab of a browser is the first thing a visitor sees of a site, so the
 * icon has to be the logo of the brand: the badge of the brand with the
 * geometric mark inside it.
 */
describe("the icon of the browser tab", () => {
  /**
   * The deep green of the field of the landing page.
   */
  const FOREST_900 = [5, 19, 13] as const;

  it("draws the badge of the brand", () => {
    const pixels = renderTabIcon({ size: 64 });

    // The image is a square of RGBA bytes.
    expect(pixels).toHaveLength(64 * 64 * 4);
  });

  it("keeps the badge inside the icon", () => {
    const size = 64;
    const pixels = renderTabIcon({ size });

    /**
     * The color of the pixel at a position of the image.
     */
    const at = (x: number, y: number) => {
      const index = (y * size + x) * 4;

      return {
        red: pixels[index] ?? 0,
        green: pixels[index + 1] ?? 0,
        blue: pixels[index + 2] ?? 0,
      };
    };

    // The corner of the icon is the field of the brand, never the badge, so
    // the badge never touches the edge of the icon.
    for (const [x, y] of [
      [0, 0],
      [size - 1, 0],
      [0, size - 1],
      [size - 1, size - 1],
    ] as const) {
      expect(at(x, y)).toEqual({
        red: FOREST_900[0],
        green: FOREST_900[1],
        blue: FOREST_900[2],
      });
    }
  });

  it("paints the mark of the badge in the green of the brand", () => {
    const size = 128;
    const pixels = renderTabIcon({ size });

    // The middle of the top of the mark is the light green of the gradient.
    const index = (Math.round(size * 0.28) * size + Math.round(size * 0.5)) * 4;

    const red = pixels[index] ?? 0;
    const green = pixels[index + 1] ?? 0;
    const blue = pixels[index + 2] ?? 0;

    expect(green).toBeGreaterThan(red);
    expect(green).toBeGreaterThan(blue);
  });

  it("draws the mark as a solid silhouette", () => {
    const size = 128;
    const pixels = renderTabIcon({ size });

    // The mark of the brand is a solid shape, so the middle of it is the
    // green of the mark and never the field of the badge.
    const index = (Math.round(size * 0.35) * size + Math.round(size * 0.5)) * 4;

    const red = pixels[index] ?? 0;
    const green = pixels[index + 1] ?? 0;
    const blue = pixels[index + 2] ?? 0;

    expect(green).toBeGreaterThan(red);
    expect(green).toBeGreaterThan(blue);
  });

  it("shows the badge at every size the browser asks for", () => {
    for (const size of [16, 32, 48, 180, 512]) {
      const pixels = renderTabIcon({ size });

      expect(pixels).toHaveLength(size * size * 4);

      // The icon has something to show: the badge covers a real share of the
      // image, so the tab never shows an empty square.
      let covered = 0;

      for (let index = 0; index < pixels.length; index += 4) {
        const red = pixels[index] ?? 0;
        const green = pixels[index + 1] ?? 0;
        const blue = pixels[index + 2] ?? 0;

        if (green > red && green > blue) {
          covered += 1;
        }
      }

      expect(covered / (size * size)).toBeGreaterThan(0.05);
    }
  });

  it("keeps the badge and the mark in the same space", () => {
    const size = 64;
    const ratio = 1;

    const badge = scaleLoops(
      readLoops(
        `M 0 0 L ${AIVO_MARK_SIZE[0]} 0 L ${AIVO_MARK_SIZE[0]} ${AIVO_MARK_SIZE[1]} L 0 ${AIVO_MARK_SIZE[1]} Z`,
      ),
      AIVO_MARK_SIZE,
      size,
      ratio,
    );

    const mark = scaleLoops(
      readLoops(AIVO_MARK_PATH),
      AIVO_MARK_SIZE,
      size,
      ratio,
    );

    // The mark sits inside the badge.
    const badgeRight = Math.max(
      ...(badge[0] ?? []).map((point) => point.x),
    );
    const markRight = Math.max(
      ...(mark[0] ?? []).map((point) => point.x),
    );

    expect(markRight).toBeLessThan(badgeRight);

    // And the mark is a single loop, so it is a solid silhouette.
    expect(mark).toHaveLength(1);
  });
});
