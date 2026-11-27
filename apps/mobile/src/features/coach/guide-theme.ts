/**
 * The AIVO coach guide design tokens.
 *
 * The guide of an exercise is read before a session: in a bright gym, in a
 * dark room, sometimes in a hurry. The guide therefore carries its own deep
 * forest field with a mint accent, the direction of the landing page and of
 * the Home page, so the guide speaks the same visual language as the rest
 * of the product.
 *
 * The roles come from the shared guide palette of `@aivo/theme`, so the Web
 * app and the Mobile app read the same values and only one table of colors
 * exists.
 *
 * The workout screens of the coach keep the product palette: they are read
 * while the user is moving. This module is only for the guide, which is
 * read while the user is still.
 */

import { useMemo } from "react";

import { guidePaletteFor, type GuidePalette } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/** The color roles of the guide. */
export type GuideColorRoles = GuidePalette;

/**
 * Map the shared palette onto the roles of the guide.
 */
export function guideColors(mode: "dark" | "light"): GuideColorRoles {
  return guidePaletteFor(mode);
}

/**
 * The colors of the guide.
 *
 * The hook reads the theme of the app, so the guide follows the preference
 * of the visitor without every component knowing about the preference.
 */
export function useGuideColors(): GuideColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => guideColors(mode), [mode]);
}
