import { describe, expect, it } from "vitest";

import { AIVO_MARK_PATH, AIVO_MARK_SIZE } from "./mark";
import { renderMark, readLoops } from "./mark-render";

/**
 * The rasterizer of the mark.
 *
 * The app icon and the other derived assets are rendered from the shared
 * geometry, so they show the very same shape as the interface. These tests
 * hold the renderer to that: the mark must land where the geometry says, and
 * the shape must be the letterform of the master file.
 */
const NAVY: [number, number, number] = [12, 33, 54];
const GREEN: [number, number, number] = [5, 135, 75];

/**
 * Render the mark with the shared geometry.
 */
function render(
  size: number,
  ratio: number,
  background: [number, number, number] | null,
) {
  return renderMark({
    path: AIVO_MARK_PATH,
    viewBox: AIVO_MARK_SIZE,
    size,
    ratio,
    color: GREEN,
    background,
  });
}

/**
 * The color of the pixel at a position of the image.
 */
function pixelAt(pixels: Uint8Array, size: number, x: number, y: number) {
  const index = (y * size + x) * 4;

  return {
    red: pixels[index] ?? 0,
    green: pixels[index + 1] ?? 0,
    blue: pixels[index + 2] ?? 0,
    alpha: pixels[index + 3] ?? 0,
  };
}

/**
 * The share of the pixels of the image that carry the mark.
 */
function greenShare(pixels: Uint8Array, size: number) {
  let green = 0;

  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index] ?? 0;
    const channel = pixels[index + 1] ?? 0;
    const blue = pixels[index + 2] ?? 0;

    if (channel > red + 40 && channel > blue + 20) {
      green += 1;
    }
  }

  return green / (size * size);
}

/**
 * The highest alpha of the image.
 */
function maxAlpha(pixels: Uint8Array) {
  let highest = 0;

  for (let index = 3; index < pixels.length; index += 4) {
    highest = Math.max(highest, pixels[index] ?? 0);
  }

  return highest;
}

/**
 * The area of a loop, by the shoelace formula.
 */
function area(loop: { x: number; y: number }[]) {
  let total = 0;

  for (let index = 0; index < loop.length; index += 1) {
    const current = loop[index];
    const following = loop[(index + 1) % loop.length];

    if (!current || !following) {
      continue;
    }

    total += current.x * following.y - following.x * current.y;
  }

  return Math.abs(total) / 2;
}

describe("the rasterizer of the mark", () => {
  it("reads the outline of the letterform and its counter", () => {
    const loops = readLoops(AIVO_MARK_PATH);

    expect(loops).toHaveLength(2);
    expect(loops[0]?.length).toBeGreaterThan(10);
    expect(loops[1]?.length).toBeGreaterThan(5);
  });

  it("draws the mark on the background it is given", () => {
    const size = 64;
    const pixels = render(size, 0.62, NAVY);

    // The corner of the icon is the background, never the mark.
    expect(pixelAt(pixels, size, 0, 0)).toEqual({
      red: NAVY[0],
      green: NAVY[1],
      blue: NAVY[2],
      alpha: 255,
    });
  });

  it("draws the mark where the geometry says", () => {
    const size = 256;
    const ratio = 0.8;
    const pixels = render(size, ratio, NAVY);

    const scale = (size * ratio) / AIVO_MARK_SIZE[0];
    const offsetX = (size - AIVO_MARK_SIZE[0] * scale) / 2;
    const offsetY = (size - AIVO_MARK_SIZE[1] * scale) / 2;

    // A point of the outline of the letterform is green.
    const outline = readLoops(AIVO_MARK_PATH)[0] ?? [];
    const point = outline[0];

    expect(point).toBeDefined();

    if (!point) {
      return;
    }

    const x = Math.round(point.x * scale + offsetX);
    const y = Math.round(point.y * scale + offsetY);

    const pixel = pixelAt(pixels, size, x, y);

    expect(pixel.green).toBeGreaterThan(pixel.red);
    expect(pixel.green).toBeGreaterThan(pixel.blue);
  });

  it("keeps the counter of the letterform empty", () => {
    const size = 256;
    const ratio = 0.62;
    const pixels = render(size, ratio, NAVY);

    const loops = readLoops(AIVO_MARK_PATH);
    const outline = area(loops[0] ?? []);
    const counter = area(loops[1] ?? []);

    // The counter is a real hole, so it has an area of its own.
    expect(counter).toBeGreaterThan(0);
    expect(counter).toBeLessThan(outline);

    // The rendered mark covers the outline without the counter, so the
    // counter is really punched out of the shape.
    const scale = (size * ratio) / AIVO_MARK_SIZE[0];
    const expected = ((outline - counter) * scale * scale) / (size * size);

    expect(greenShare(pixels, size)).toBeCloseTo(expected, 1);
  });

  it("keeps the mark inside the image", () => {
    const size = 128;
    const pixels = render(size, 0.62, NAVY);

    // The four corners stay the background, so the launcher mask never
    // clips the mark.
    for (const [x, y] of [
      [0, 0],
      [size - 1, 0],
      [0, size - 1],
      [size - 1, size - 1],
    ] as const) {
      const pixel = pixelAt(pixels, size, x, y);

      expect(pixel.red).toBe(NAVY[0]);
      expect(pixel.green).toBe(NAVY[1]);
    }
  });

  it("draws a mark of a believable size", () => {
    const size = 256;
    const pixels = render(size, 0.62, NAVY);

    // The letterform covers a small share of the icon, so the mark stays a
    // mark and never turns into a block.
    const share = greenShare(pixels, size);

    expect(share).toBeGreaterThan(0.05);
    expect(share).toBeLessThan(0.4);
  });

  it("keeps the mark transparent on a transparent canvas", () => {
    const size = 64;
    const pixels = render(size, 0.78, null);

    // The corner is fully transparent.
    expect(pixelAt(pixels, size, 0, 0).alpha).toBe(0);

    // And the mark itself is fully opaque.
    expect(maxAlpha(pixels)).toBe(255);
  });
});
