import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The colors of the Mobile app.
 *
 * The theme owns the palette, so a screen never hardcodes a color. The sign
 * out of the profile kept the dark-theme red in the light theme, and the
 * text of a button ignored the theme.
 */
const SOURCES = [
  "src/app/(tabs)/profile/index.tsx",
  "src/features/schedule/screens/schedule-today-screen.tsx",
  "src/features/dashboard/screens/dashboard-screen.tsx",
  "src/features/missions/components/missions-widget.tsx",
];

/**
 * The colors a screen must never write by hand.
 *
 * The white and the black of a camera overlay are allowed: they sit on live
 * video and not on a surface of the theme.
 */
const FORBIDDEN = ["#F08A8A", "#C93A3A"];

describe("the colors of the Mobile app", () => {
  it("never hardcodes the color of a surface", () => {
    for (const source of SOURCES) {
      const content = readFileSync(join(process.cwd(), source), "utf8");

      for (const color of FORBIDDEN) {
        expect(content, `${source} must not use ${color}`).not.toContain(color);
      }
    }
  });

  it("reads the danger of the theme for the sign-out", () => {
    // The sign-out is a row of the settings, and the row owns the danger
    // color of the theme.
    const row = readFileSync(
      join(
        process.cwd(),
        "src/features/settings/components/settings-row.tsx",
      ),
      "utf8",
    );

    expect(row).toContain("colors.danger");
  });

  it("reads the text of a brand surface from the theme", () => {
    // The button that completes an activity sits on a brand surface, so its
    // text reads the theme and never a hardcoded white.
    const content = readFileSync(
      join(
        process.cwd(),
        "src/features/schedule/components/schedule-timeline.tsx",
      ),
      "utf8",
    );

    expect(content).toContain("colors.onBrandSurface");
  });
});
