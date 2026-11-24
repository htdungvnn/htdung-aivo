/**
 * The palette of the settings of AIVO.
 *
 * The settings and the information of the user carry the deep forest field
 * of the brand, the same direction as the Home page and the landing page.
 * The palette is not a new one: it is the forest palette of `@aivo/theme`,
 * so the settings, the Home and the landing page never drift apart.
 *
 * The roles below are the ones the settings need and the ones the forest
 * palette does not name: the field of the settings is the canvas, a card is
 * the surface, a row that is pressed is the `surfaceHigh` and the badges
 * live on the `brand` at a low opacity.
 */

import { useMemo } from "react";

import { homePaletteFor, type HomePalette } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The color roles of the settings.
 *
 * The settings need one role the forest palette does not carry: the field
 * behind the cards of a screen is a gradient, and its deepest tone is the
 * `canvas` of the forest field.
 */
export type SettingsPalette = HomePalette & {
  /** The card of the settings, sitting on the forest field. */
  card: string;
  /** The hairline between two rows of a card. */
  hairline: string;
  /** The tint of the badge of a row. */
  badge: string;
  /** The ink of the badge of a row. */
  badgeInk: string;
};

/** The settings palette of the dark theme. */
const darkSettingsPalette: SettingsPalette = {
  ...homePaletteFor("dark"),
  card: "#0F2319",
  hairline: "rgba(16, 185, 129, 0.12)",
  badge: "rgba(16, 185, 129, 0.16)",
  badgeInk: "#6EE7B7",
};

/** The settings palette of the light theme. */
const lightSettingsPalette: SettingsPalette = {
  ...homePaletteFor("light"),
  card: "#FFFFFF",
  hairline: "rgba(5, 150, 105, 0.14)",
  badge: "rgba(5, 150, 105, 0.12)",
  badgeInk: "#046B3B",
};

/**
 * The palette of the settings of a theme mode.
 */
export function settingsPaletteFor(mode: "dark" | "light"): SettingsPalette {
  return mode === "light" ? lightSettingsPalette : darkSettingsPalette;
}

/**
 * The colors of the settings.
 *
 * The hook reads the theme of the app, so the settings follow the
 * preference of the visitor without every component knowing about it.
 */
export function useSettingsColors(): SettingsPalette {
  const { mode } = useThemeMode();

  return useMemo(() => settingsPaletteFor(mode), [mode]);
}
