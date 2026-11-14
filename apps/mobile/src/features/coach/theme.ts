/**
 * The AIVO coach design tokens.
 *
 * The coach screens are used while the user is exercising: the interface is
 * read at a glance, in a bright gym or in a dark room. The language is the
 * same "Calm Intelligence" as the rest of the app, with one strong accent
 * for the one action that matters.
 */

import { useMemo } from "react";

import { paletteFor, type ThemeMode } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/** The color roles of the coach screens. */
export type CoachColorRoles = {
  canvas: string;
  surface: string;
  brand: string;
  brandSurface: string;
  brandDeep: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentInk: string;
  onBrand: string;
  ink: string;
  muted: string;
  mist: string;
  danger: string;
  line: string;
};

/**
 * Map the shared palette onto the roles of the coach screens.
 */
export function coachColors(mode: ThemeMode): CoachColorRoles {
  const palette = paletteFor(mode);

  return {
    canvas: palette.canvas,
    surface: palette.surface,
    brand: palette.brand,
    brandSurface: palette.brandSurface,
    brandDeep: palette.brandDeep,
    accent: palette.accent,
    accentHover: palette.accentHover,
    accentSoft: palette.accentSoft,
    accentInk: palette.accentInk,
    onBrand: palette.onBrand,
    ink: palette.ink,
    muted: palette.muted,
    mist: palette.mist,
    danger: palette.danger,
    line: palette.line,
  };
}

/**
 * The colors of the coach screens.
 */
export function useCoachColors(): CoachColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => coachColors(mode), [mode]);
}

/** The spacing scale of the coach screens. */
export const CoachSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** The radius scale of the coach screens. */
export const CoachRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  pill: 999,
} as const;

/**
 * The minimum height of a touch target.
 *
 * The coach is used while the user is moving, so the targets are larger than
 * the minimum: a mistake costs a repetition.
 */
export const MIN_TOUCH_TARGET = 56;
