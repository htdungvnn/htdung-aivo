/**
 * The forest palette of the app.
 *
 * The Home page and the Plan page carry the same deep forest field, the
 * direction of the landing page. The palette lives in `@aivo/theme`, so the
 * Web app and the Mobile app read the same values; this hook is only the
 * bridge between that shared palette and the theme of the device.
 *
 * The hook lives in the neutral layer of the app, so the two features that
 * use the forest field never import from one another.
 */

import { useMemo } from "react";

import { homePaletteFor, type HomePalette } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/** The color roles of the forest field. */
export type ForestColorRoles = HomePalette;

/**
 * Map the shared palette onto the roles of the forest field.
 */
export function forestColors(mode: "dark" | "light"): ForestColorRoles {
  return homePaletteFor(mode);
}

/**
 * The colors of the forest field.
 *
 * The hook reads the theme of the app, so the pages follow the preference of
 * the visitor without every component knowing about it.
 */
export function useForestColors(): ForestColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => forestColors(mode), [mode]);
}
