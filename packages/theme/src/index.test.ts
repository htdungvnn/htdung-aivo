import { describe, expect, it } from "vitest";

import {
  DEFAULT_THEME_MODE,
  darkPalette,
  lightPalette,
  paletteFor,
  resolveThemeMode,
  type ThemeMode,
} from "./index";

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

/**
 * The color of a translucent foreground over an opaque background.
 *
 * The interface draws the brand at 70% and 80% opacity, so the contrast of
 * a label has to be checked against the blended color, not the raw one.
 */
function over(foreground: string, alpha: number, background: string): string {
  const parse = (hex: string): number[] =>
    [0, 2, 4].map((offset) => parseInt(hex.slice(offset + 1, offset + 3), 16));

  const source = parse(foreground);
  const target = parse(background);

  return `#${source
    .map((value, index) =>
      Math.round(value * alpha + (target[index] ?? 0) * (1 - alpha))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

describe("resolveThemeMode", () => {
  it("keeps an exact mode", () => {
    expect(resolveThemeMode("light")).toBe("light");
    expect(resolveThemeMode("dark")).toBe("dark");
  });

  it("ignores the case and the surrounding spaces", () => {
    expect(resolveThemeMode("LIGHT")).toBe("light");
    expect(resolveThemeMode("  Dark ")).toBe("dark");
  });

  it("falls back to the default mode for an unknown value", () => {
    expect(resolveThemeMode(null)).toBe(DEFAULT_THEME_MODE);
    expect(resolveThemeMode(undefined)).toBe(DEFAULT_THEME_MODE);
    expect(resolveThemeMode("")).toBe(DEFAULT_THEME_MODE);
    expect(resolveThemeMode("system")).toBe(DEFAULT_THEME_MODE);
    expect(resolveThemeMode("solarized")).toBe(DEFAULT_THEME_MODE);
  });
});

describe("the default theme mode", () => {
  it("is dark", () => {
    expect(DEFAULT_THEME_MODE).toBe("dark");
  });
});

describe("paletteFor", () => {
  it("returns the matching palette", () => {
    expect(paletteFor("dark")).toBe(darkPalette);
    expect(paletteFor("light")).toBe(lightPalette);
  });

  it("uses a different canvas in each mode", () => {
    expect(darkPalette.canvas).not.toBe(lightPalette.canvas);
  });

  it("uses a different ink in each mode", () => {
    expect(darkPalette.ink).not.toBe(lightPalette.ink);
  });

  it("keeps the solid brand background green in both modes", () => {
    expect(darkPalette.brandSurface).toBe("#05874B");
    expect(lightPalette.brandSurface).toBe("#05874B");
  });

  it("keeps the navy band in both modes", () => {
    expect(darkPalette.brandDeep).toBe("#0C2136");
    expect(lightPalette.brandDeep).toBe("#0C2136");
  });

  it("lifts the brand in the dark mode so it stays readable", () => {
    expect(darkPalette.brand).not.toBe(lightPalette.brand);
    expect(darkPalette.brand).toBe("#5CE5A4");
  });
});

describe("the palettes", () => {
  const palettes: Array<[string, typeof darkPalette]> = [
    ["dark", darkPalette],
    ["light", lightPalette],
  ];

  it.each(palettes)("%s carries every token", (_name, palette) => {
    for (const [token, value] of Object.entries(palette)) {
      expect(value, token).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it.each(palettes)("%s keeps the accent ink readable on the accent surface", (_name, palette) => {
    expect(contrastRatio(palette.accentInk, palette.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the accent ink readable at 75% opacity", (_name, palette) => {
    const blended = over(palette.accentInk, 0.75, palette.accent);

    expect(contrastRatio(blended, palette.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the ink readable on the brand surface", (_name, palette) => {
    expect(contrastRatio(palette.onBrand, palette.brand)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the on-brand ink readable on the brand surface", (_name, palette) => {
    expect(palette.onBrandSurface).toBe("#FFFFFF");
    expect(contrastRatio(palette.onBrandSurface, palette.brandSurface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the body text readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.ink, palette.canvas)).toBeGreaterThanOrEqual(7);
  });

  it.each(palettes)("%s keeps the body text readable on the surface", (_name, palette) => {
    expect(contrastRatio(palette.ink, palette.surface)).toBeGreaterThanOrEqual(7);
  });

  it.each(palettes)("%s keeps the body text readable on the secondary surface", (_name, palette) => {
    expect(contrastRatio(palette.ink, palette.surfaceAlt)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the muted text readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.muted, palette.canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the muted text readable on the secondary surface", (_name, palette) => {
    expect(contrastRatio(palette.muted, palette.surfaceAlt)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the brand accent readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the brand accent readable on the surface", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the brand accent readable on the secondary surface", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.surfaceAlt)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the brand accent readable on the soft surface", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.mist)).toBeGreaterThanOrEqual(4.5);
  });

  /*
   * The interface draws the brand label at 70% and 80% opacity, so the
   * blended color has to reach the contrast threshold, not the raw one.
   */
  it.each(palettes)("%s keeps the brand accent readable at 70% opacity", (_name, palette) => {
    for (const background of [
      palette.canvas,
      palette.surface,
      palette.surfaceAlt,
      palette.mist,
    ]) {
      const blended = over(palette.brand, 0.7, background);

      expect(contrastRatio(blended, background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(palettes)("%s keeps the brand accent readable at 80% opacity", (_name, palette) => {
    const blended = over(palette.brand, 0.8, palette.canvas);

    expect(contrastRatio(blended, palette.canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps white readable on the navy band", (_name, palette) => {
    for (const alpha of [0.6, 0.7, 0.75, 0.8, 0.85, 0.9]) {
      const blended = over("#FFFFFF", alpha, palette.brandDeep);

      expect(contrastRatio(blended, palette.brandDeep)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(palettes)("%s keeps the soft accent readable on the navy band", (_name, palette) => {
    expect(contrastRatio(palette.accentSoft, palette.brandDeep)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the danger color readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.danger, palette.canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(palettes)("%s keeps the danger color readable on the surface", (_name, palette) => {
    expect(contrastRatio(palette.danger, palette.surface)).toBeGreaterThanOrEqual(4.5);
  });

  /*
   * A chart series is a graphical object, so WCAG asks for 3:1 instead of
   * the 4.5:1 of a body text.
   */
  it.each(palettes)("%s keeps the chart series readable on the canvas", (_name, palette) => {
    expect(contrastRatio(palette.series, palette.canvas)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(palette.series, palette.surface)).toBeGreaterThanOrEqual(3);
  });

  it.each(palettes)("%s keeps the two chart series apart", (_name, palette) => {
    expect(contrastRatio(palette.brand, palette.series)).toBeGreaterThan(1.3);
  });

  it.each(palettes)("%s keeps the mark visible on the navy band", (_name, palette) => {
    expect(contrastRatio(palette.mark, palette.brandDeep)).toBeGreaterThanOrEqual(3);
  });
});

describe("the theme preference", () => {
  it("pairs a mode with a locale", () => {
    const preference: { mode: ThemeMode; locale: "vi" } = {
      mode: DEFAULT_THEME_MODE,
      locale: "vi",
    };

    expect(preference.mode).toBe("dark");
  });
});
