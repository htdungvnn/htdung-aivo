import { DEFAULT_THEME_MODE, resolveThemeMode, type ThemeMode } from "@aivo/theme";

/**
 * The theme preference of the Web app.
 *
 * The preference lives in `localStorage` only. It is not synced to the
 * account, it holds no secret, and it never influences an authorization
 * decision.
 */

/** The key the theme preference is stored under. */
export const THEME_STORAGE_KEY = "aivo.theme";

/**
 * Read the stored theme mode.
 *
 * A missing or corrupt preference falls back to the default theme, which is
 * dark. The visitor never sees an unstyled interface because of a bad value
 * in the storage.
 */
export function readStoredThemeMode(): ThemeMode {
  if (typeof window === "undefined") {
    return DEFAULT_THEME_MODE;
  }

  try {
    return resolveThemeMode(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    // A browser in private mode can refuse to read the storage.
    return DEFAULT_THEME_MODE;
  }
}

/** Store the theme mode on the device. */
export function writeStoredThemeMode(mode: ThemeMode): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // The preference simply does not survive a reload. That is acceptable.
  }
}

/**
 * Apply the theme mode to the document.
 *
 * The dark theme is a class on the `<html>` element, so every color token
 * follows it. The `color-scheme` property tells the browser which scrollbars
 * and form controls to draw.
 */
export function applyThemeMode(mode: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}
