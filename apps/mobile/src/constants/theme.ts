/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import "@/global.css";

import { Platform } from "react-native";
import { darkPalette, lightPalette } from "@aivo/theme";

/**
 * The AIVO design tokens.
 *
 * The values come from the shared `@aivo/theme` package, so the Mobile app
 * and the Web app speak the same visual language. Dark is the default theme
 * of AIVO.
 */
export const Colors = {
  light: {
    text: lightPalette.ink,
    background: lightPalette.canvas,
    backgroundElement: lightPalette.surface,
    backgroundSelected: lightPalette.mist,
    textSecondary: lightPalette.muted,
    canvas: lightPalette.canvas,
    surface: lightPalette.surface,
    surfaceAlt: lightPalette.surfaceAlt,
    brand: lightPalette.brand,
    brandSurface: lightPalette.brandSurface,
    brandHover: lightPalette.brandHover,
    onBrandSurface: lightPalette.onBrandSurface,
    lime: lightPalette.lime,
    limeSoft: lightPalette.limeSoft,
    limeInk: lightPalette.limeInk,
    ink: lightPalette.ink,
    muted: lightPalette.muted,
    line: lightPalette.line,
    mist: lightPalette.mist,
    lavender: lightPalette.lavender,
    danger: lightPalette.danger,
  },
  dark: {
    text: darkPalette.ink,
    background: darkPalette.canvas,
    backgroundElement: darkPalette.surface,
    backgroundSelected: darkPalette.mist,
    textSecondary: darkPalette.muted,
    canvas: darkPalette.canvas,
    surface: darkPalette.surface,
    surfaceAlt: darkPalette.surfaceAlt,
    brand: darkPalette.brand,
    brandSurface: darkPalette.brandSurface,
    brandHover: darkPalette.brandHover,
    onBrandSurface: darkPalette.onBrandSurface,
    lime: darkPalette.lime,
    limeSoft: darkPalette.limeSoft,
    limeInk: darkPalette.limeInk,
    ink: darkPalette.ink,
    muted: darkPalette.muted,
    line: darkPalette.line,
    mist: darkPalette.mist,
    lavender: darkPalette.lavender,
    danger: darkPalette.danger,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
