/**
 * The theme of AIVO.
 *
 * Dark is the default. The preference lives on the device only: the Web app
 * keeps it in `localStorage`, the Mobile app in `AsyncStorage`. It is never
 * synced to the account and it never influences an authorization decision.
 */

import { darkPalette, lightPalette, type ThemePalette } from "./colors";
import {
  AIVO_BADGE_FILL_OPACITY,
  AIVO_BADGE_RADIUS,
  AIVO_BADGE_STROKE,
  AIVO_BADGE_STROKE_OPACITY,
  AIVO_BRAND_NAME,
  AIVO_MARK_GRADIENT_FROM,
  AIVO_MARK_GRADIENT_TO,
  AIVO_MARK_PATH,
  AIVO_MARK_SIZE,
  AIVO_MARK_TIGHT_BOX,
  AIVO_MARK_TIGHT_VIEW_BOX,
  AIVO_MARK_VIEW_BOX,
} from "./mark";

export { darkPalette, lightPalette };
export type { ThemePalette };

export {
  chartPaletteFor,
  darkChartPalette,
  lightChartPalette,
  type ChartColorRole,
  type ChartPalette,
} from "./chart-colors";

export {
  emberScale,
  utilityMark,
  utilityOutline,
  utilityScale,
  utilitySuccess,
  utilitySurface,
} from "./landing-colors";

export {
  renderBrandLockup,
  renderBrandMark,
  type BrandLockupRenderOptions,
  type BrandMarkRenderOptions,
} from "./brand-mark-render";

export { renderTabIcon, type TabIconOptions } from "./tab-icon";

export {
  darkHomePalette,
  homePaletteFor,
  lightHomePalette,
  type HomePalette,
} from "./home-colors";

export {
  darkGuidePalette,
  guidePaletteFor,
  lightGuidePalette,
  type GuidePalette,
} from "./guide-colors";

export {
  AIVO_BADGE_FILL_OPACITY,
  AIVO_BADGE_RADIUS,
  AIVO_BADGE_STROKE,
  AIVO_BADGE_STROKE_OPACITY,
  AIVO_BRAND_NAME,
  AIVO_MARK_GRADIENT_FROM,
  AIVO_MARK_GRADIENT_TO,
  AIVO_MARK_PATH,
  AIVO_MARK_SIZE,
  AIVO_MARK_TIGHT_BOX,
  AIVO_MARK_TIGHT_VIEW_BOX,
  AIVO_MARK_VIEW_BOX,
};

/** The two theme modes of AIVO. */
export type ThemeMode = "dark" | "light";

/** The theme mode used when the visitor has no stored preference. */
export const DEFAULT_THEME_MODE: ThemeMode = "dark";

/**
 * Resolve a stored value into a theme mode.
 *
 * Anything that is not a known mode falls back to the default, so a corrupt
 * or hand-edited preference can never leave the interface unstyled.
 */
export function resolveThemeMode(value: string | null | undefined): ThemeMode {
  const normalized = value?.trim().toLowerCase();

  if (normalized === "light" || normalized === "dark") {
    return normalized;
  }

  return DEFAULT_THEME_MODE;
}

/** The palette of a theme mode. */
export function paletteFor(mode: ThemeMode): ThemePalette {
  return mode === "light" ? lightPalette : darkPalette;
}

/** The theme and the language of AIVO, as stored on the device. */
export type ThemePreference = {
  mode: ThemeMode;
  locale: "vi" | "en";
};