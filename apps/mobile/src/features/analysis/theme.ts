/**
 * The AIVO analysis design tokens.
 *
 * The analysis reads as a report of what the data shows, so the tokens are
 * quiet: a soft canvas, one card surface and a single accent that marks the
 * value the visitor came for. The colors follow the theme of the app.
 */

import { useMemo } from "react";

import { paletteFor, type ThemeMode } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/** The color roles of the analysis screens. */
export type AnalysisColorRoles = {
  canvas: string;
  surface: string;
  brand: string;
  brandSurface: string;
  brandDeep: string;
  accent: string;
  accentInk: string;
  series: string;
  ink: string;
  muted: string;
  mist: string;
  line: string;
  danger: string;
  onBrand: string;
};

/**
 * Map the shared palette onto the roles of the analysis screens.
 */
export function analysisColors(mode: ThemeMode): AnalysisColorRoles {
  const palette = paletteFor(mode);

  return {
    canvas: palette.canvas,
    surface: palette.surface,
    brand: palette.brand,
    brandSurface: palette.brandSurface,
    brandDeep: palette.brandDeep,
    accent: palette.accent,
    accentInk: palette.accentInk,
    series: palette.series,
    ink: palette.ink,
    muted: palette.muted,
    mist: palette.mist,
    line: palette.line,
    danger: palette.danger,
    onBrand: palette.onBrand,
  };
}

/**
 * The colors of the analysis screens.
 *
 * The hook reads the theme of the app, so the screens follow the preference
 * of the visitor without every component knowing about the preference.
 */
export function useAnalysisColors(): AnalysisColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => analysisColors(mode), [mode]);
}

/** The spacing scale of the analysis screens. */
export const AnalysisSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** The radius scale of the analysis screens. */
export const AnalysisRadius = {
  sm: 12,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

/**
 * The minimum height of a touch target.
 *
 * 48dp is the smallest target that stays comfortable on a phone.
 */
export const MIN_TOUCH_TARGET = 48;
