import { useMemo } from "react";

import { homePaletteFor, type HomePalette } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The color roles of the Home dashboard.
 *
 * The Home page carries its own deep forest field, the same direction as the
 * landing page. The roles mirror the ones of `HomePalette` of `@aivo/theme`,
 * so a component of the dashboard never names a hex.
 */
export type HomeColorRoles = HomePalette;

/**
 * Map the shared palette onto the roles of the Home dashboard.
 */
export function homeColors(mode: "dark" | "light"): HomeColorRoles {
  return homePaletteFor(mode);
}

/**
 * The colors of the Home dashboard.
 *
 * The hook reads the theme of the app, so the dashboard follows the
 * preference of the visitor without every component knowing about it.
 */
export function useHomeColors(): HomeColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => homeColors(mode), [mode]);
}
