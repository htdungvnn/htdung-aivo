/**
 * The theme preference of the Mobile app.
 *
 * The preference lives on the device only. It is not synced to the account, it
 * holds no secret, and it never influences an authorization decision.
 */

import { DEFAULT_THEME_MODE, resolveThemeMode, type ThemeMode } from "@aivo/theme";

/** The key the theme preference is stored under. */
export const THEME_STORAGE_KEY = "aivo.theme";

/**
 * The storage the preference is read from and written to.
 *
 * The storage is a parameter so this module stays free of the native modules
 * and the tests can run against an in-memory implementation.
 */
export type ThemeStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

/**
 * The theme the visitor chose.
 *
 * A stored preference always wins. A missing, unreadable or corrupt
 * preference falls back to the default theme of AIVO, which is dark. A
 * failing storage must never leave the app without a theme.
 */
export async function readStoredThemeMode(
  storage: ThemeStorage,
): Promise<ThemeMode> {
  try {
    const stored = await storage.getItem(THEME_STORAGE_KEY);

    return resolveThemeMode(stored);
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

/** Store the theme on the device. */
export async function writeStoredThemeMode(
  mode: ThemeMode,
  storage: ThemeStorage,
): Promise<void> {
  try {
    await storage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // The preference simply does not survive a restart. That is acceptable.
  }
}
