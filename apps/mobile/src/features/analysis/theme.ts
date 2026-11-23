/**
 * The palette of the analysis.
 *
 * The analysis is the second view of the AI assistant, so it carries the deep
 * forest field of the app, the same direction as the Home page and the Plan
 * page. The roles come from the shared forest palette of `@aivo/theme`, so
 * the three pages of the app speak one visual language and only one table of
 * colors exists.
 *
 * The analysis needs a few more insets than the forest field names by
 * default: a card of the analysis is the `surface`, a tile inside a card is
 * the `surfaceHigh` and the track of a chart is the `surfaceLowest`.
 *
 * The last four roles are the names the older parts of the analysis already
 * read. They point at the forest field, so a section never has to know that
 * the field changed.
 */

import { useMemo } from "react";

import { homePaletteFor, type HomePalette } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/** The color roles of the analysis. */
export type AnalysisColorRoles = HomePalette & {
  /** The raised block inside a card, under the name the older sections use. */
  mist: string;
  /** The readable green, under the name the older sections use. */
  accent: string;
  /** The ink on top of the accent, under the name the older sections use. */
  accentInk: string;
  /** The second series of a chart, under the name the older sections use. */
  series: string;
};

/**
 * Map the shared palette onto the roles of the analysis.
 */
export function analysisColors(mode: "dark" | "light"): AnalysisColorRoles {
  const palette = homePaletteFor(mode);

  return {
    ...palette,
    mist: palette.surfaceHigh,
    accent: palette.brand,
    accentInk: palette.onBrand,
    series: palette.tertiary,
  };
}

/**
 * The colors of the analysis.
 *
 * The hook reads the theme of the app, so the screens follow the preference
 * of the visitor without every component knowing about the preference.
 */
export function useAnalysisColors(): AnalysisColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => analysisColors(mode), [mode]);
}

/**
 * The minimum height of a touch target.
 *
 * 48dp is the smallest target that stays comfortable on a phone.
 */
export const MIN_TOUCH_TARGET = 48;
