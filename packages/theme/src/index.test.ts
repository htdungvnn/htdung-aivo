import { describe, expect, it } from "vitest";

import {
  DEFAULT_THEME_MODE,
  darkPalette,
  lightPalette,
  paletteFor,
  resolveThemeMode,
  type ThemeMode,
} from "./index";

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

  it("keeps the solid brand background dark in both modes", () => {
    expect(darkPalette.brandSurface).toBe("#163A2E");
    expect(lightPalette.brandSurface).toBe("#173B32");
  });

  it("lifts the accent in the dark mode so it stays readable", () => {
    expect(darkPalette.brand).not.toBe(lightPalette.brand);
    expect(darkPalette.brand).toBe("#8FD44E");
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

  it.each(palettes)("%s keeps the lime ink readable on the lime surface", (_name, palette) => {
    expect(palette.limeInk).toBe("#102E27");
  });

  it.each(palettes)("%s keeps the on-brand ink readable on the brand surface", (_name, palette) => {
    expect(palette.onBrandSurface).toBe("#FFFFFF");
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
