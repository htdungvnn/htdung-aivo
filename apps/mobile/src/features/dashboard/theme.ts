import { useMemo } from "react";

import { paletteFor, type ThemeMode } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The AIVO dashboard design tokens.
 *
 * The dashboard is the first screen a user sees, so the tokens are quiet: a
 * soft canvas, one card surface and a single accent that marks the value the
 * visitor came for. The colors follow the theme of the app.
 */

/** The color roles of the dashboard screens. */
export type DashboardColorRoles = {
  canvas: string;
  surface: string;
  brand: string;
  brandSurface: string;
  brandDeep: string;
  accent: string;
  accentInk: string;
  ink: string;
  muted: string;
  mist: string;
  line: string;
  danger: string;
  onBrand: string;
  /** The second color of a chart, next to the brand. */
  series: string;
};

/**
 * Map the shared palette onto the roles of the dashboard screens.
 */
export function dashboardColors(mode: ThemeMode): DashboardColorRoles {
  const palette = paletteFor(mode);

  return {
    canvas: palette.canvas,
    surface: palette.surface,
    brand: palette.brand,
    brandSurface: palette.brandSurface,
    brandDeep: palette.brandDeep,
    accent: palette.accent,
    accentInk: palette.accentInk,
    ink: palette.ink,
    muted: palette.muted,
    mist: palette.mist,
    line: palette.line,
    danger: palette.danger,
    onBrand: palette.onBrand,
    series: palette.series,
  };
}

/**
 * The colors of the dashboard screens.
 *
 * The hook reads the theme of the app, so the screens follow the preference
 * of the visitor without every component knowing about the preference.
 */
export function useDashboardColors(): DashboardColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => dashboardColors(mode), [mode]);
}

/**
 * The minimum height of a touch target.
 *
 * 48dp is the smallest target that stays comfortable on a phone.
 */
export const MIN_TOUCH_TARGET = 48;
