/**
 * The AIVO nutrition design tokens.
 *
 * The nutrition screens use the same "Calm Intelligence" language as the
 * onboarding: a soft canvas, a deep brand green and a single mint accent
 * for the one action that matters most on a screen.
 *
 * The colors follow the theme of the app. Dark is the default, so the canvas
 * is a deep navy and the accent is a mint green that stays readable on it.
 */

import { useMemo } from "react";

import { paletteFor, type ThemeMode } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/** The color roles of the nutrition screens. */
export type NutritionColorRoles = {
  canvas: string;
  surface: string;
  brand: string;
  brandSurface: string;
  brandDeep: string;
  accent: string;
  accentInk: string;
  onBrand: string;
  ink: string;
  muted: string;
  mist: string;
  danger: string;
  line: string;
};

/**
 * Map the shared palette onto the roles of the nutrition screens.
 *
 * `brand` is the accent that carries text and borders, so it is the readable
 * brand color of the theme. `brandSurface` is the solid background of the
 * primary button.
 */
export function nutritionColors(mode: ThemeMode): NutritionColorRoles {
  const palette = paletteFor(mode);

  return {
    canvas: palette.canvas,
    surface: palette.surface,
    brand: palette.brand,
    brandSurface: palette.brandSurface,
    brandDeep: palette.brandDeep,
    accent: palette.accent,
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
 * The colors of the nutrition screens.
 *
 * The hook reads the theme of the app, so the screens follow the preference
 * of the visitor without every component knowing about the preference.
 */
export function useNutritionColors(): NutritionColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => nutritionColors(mode), [mode]);
}

/** The spacing scale of the nutrition screens. */
export const NutritionSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** The radius scale of the nutrition screens. */
export const NutritionRadius = {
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
