/**
 * The AIVO palette.
 *
 * The values mirror `packages/theme`, which the Web app reads. The web
 * fallback is used where no native semantic colour exists, so the mobile
 * and the web draw the same product.
 */

import { Color } from "expo-router";
import { Platform } from "react-native";

export const colors = {
  background: "#141313",
  surfaceContainerLow: "#181818",
  surface: "#212121",
  surfaceContainer: "#272727",
  surfaceContainerHigh: "#2a2a2a",
  surfaceContainerHighest: "#353434",
  surfaceContainerLowest: "#0F0F0F",
  surfaceDim: "#121212",

  onSurface: "#e5e2e1",
  onSurfaceVariant: "#c4c7c8",
  onPrimaryContainer: "#636565",

  primary: "#ffffff",
  onPrimary: "#2f3131",

  outline: "#303030",
  outlineVariant: "#444748",

  error: "#EF4444",
  onError: "#FFFFFF",
  errorContainer: "#93000a",
  onErrorContainer: "#FCA5A5",

  success: "#22C55E",
  warning: "#F59E0B",
  info: "#3B82F6",

  brand: "#F97316",
  brandLight: "#FB923C",
} as const;

/**
 * The separator between two sections.
 *
 * iOS and Android each have their own separator colour, so the native one
 * is preferred when it is available.
 */
export const separator = Platform.select({
  ios: Color.ios.separator,
  android: Color.android.dynamic.outlineVariant,
  default: "#303030",
})!;

/**
 * The status bar style that matches the dark background.
 */
export const statusBarStyle = "light" as const;
