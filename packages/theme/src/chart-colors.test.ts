import { describe, expect, it } from "vitest";

import { darkChartPalette, lightChartPalette } from "./chart-colors";
import { darkPalette, lightPalette } from "./colors";

/** The relative luminance of a `#RRGGBB` color, as WCAG 2.1 defines it. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;

    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);

  return (light! + 0.05) / (dark! + 0.05);
}

describe.each([
  ["dark", darkChartPalette, darkPalette.surface],
  ["light", lightChartPalette, lightPalette.surface],
] as const)("the %s chart palette", (_mode, palette, surface) => {
  it.each(Object.entries(palette))(
    "draws %s with a contrast of 3:1 on the surface",
    (_role, color) => {
      expect(contrast(color, surface)).toBeGreaterThanOrEqual(3);
    },
  );

  it("gives every metric its own color", () => {
    const colors = Object.values(palette);

    expect(new Set(colors).size).toBe(colors.length);
  });
});
