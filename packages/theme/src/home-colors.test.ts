import { describe, expect, it } from "vitest";

import { darkHomePalette, homePaletteFor, lightHomePalette } from "./home-colors";

/**
 * The relative luminance of a `#rrggbb` color, as WCAG 2.1 defines it.
 */
function relativeLuminance(hex: string): number {
  const channels = [0, 2, 4].map((offset) => {
    const value = parseInt(hex.slice(offset + 1, offset + 3), 16) / 255;

    return value <= 0.03928
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });

  const [red, green, blue] = channels;

  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

/**
 * The contrast ratio between two `#rrggbb` colors, as WCAG 2.1 defines it.
 */
function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);

  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);

  return (lighter + 0.05) / (darker + 0.05);
}

describe("the palette of the Home dashboard", () => {
  const palettes: Array<[string, typeof darkHomePalette]> = [
    ["dark", darkHomePalette],
    ["light", lightHomePalette],
  ];

  it.each(palettes)("%s carries every token", (_name, palette) => {
    for (const [token, value] of Object.entries(palette)) {
      expect(value, token).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it.each(palettes)("%s keeps the body text readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.ink, palette.canvas)).toBeGreaterThanOrEqual(7);
  });

  it.each(palettes)("%s keeps the body text readable on a card", (_name, palette) => {
    expect(contrastRatio(palette.ink, palette.surface)).toBeGreaterThanOrEqual(7);
  });

  it.each(palettes)("%s keeps the body text readable on an inset", (_name, palette) => {
    expect(contrastRatio(palette.ink, palette.surfaceLow)).toBeGreaterThanOrEqual(7);
  });

  it.each(palettes)("%s keeps the muted text readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.muted, palette.canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the muted text readable on a card", (_name, palette) => {
    expect(contrastRatio(palette.muted, palette.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the brand readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the brand readable on a card", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the brand readable on an inset", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.surfaceLow)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the ink readable on the solid brand", (_name, palette) => {
    expect(contrastRatio(palette.onBrand, palette.brandSurface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the danger color readable on a card", (_name, palette) => {
    expect(contrastRatio(palette.danger, palette.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the deep forest field in the dark mode", () => {
    expect(darkHomePalette.canvas).toBe("#081610");
  });

  it("keeps a different field in each mode", () => {
    expect(darkHomePalette.canvas).not.toBe(lightHomePalette.canvas);
  });

  it("resolves the palette of a mode", () => {
    expect(homePaletteFor("dark")).toBe(darkHomePalette);
    expect(homePaletteFor("light")).toBe(lightHomePalette);
  });
});
