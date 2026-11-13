/**
 * The language preference of the Mobile app.
 *
 * The preference lives on the device only. It is not synced to the account and
 * it holds no secret.
 */

import { DEFAULT_LOCALE, resolveLocale, type Locale } from "@aivo/i18n";

/** The key the language preference is stored under. */
export const LOCALE_STORAGE_KEY = "aivo.locale";

/**
 * The storage the preference is read from and written to.
 *
 * The storage is a parameter so this module stays free of the native modules
 * and the tests can run against an in-memory implementation.
 */
export type LocaleStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

/**
 * The language the visitor chose.
 *
 * A stored preference always wins. A missing, unreadable or corrupt
 * preference falls back to the default language of AIVO, which is Vietnamese.
 *
 * The language of the device is deliberately not consulted: AIVO is a
 * Vietnam-first product, so a first visit always speaks Vietnamese until
 * the visitor chooses another language.
 */
export async function readStoredLocale(
  storage: LocaleStorage,
): Promise<Locale> {
  try {
    const stored = await storage.getItem(LOCALE_STORAGE_KEY);

    return resolveLocale(stored);
  } catch {
    return DEFAULT_LOCALE;
  }
}

/** Store the language on the device. */
export async function writeStoredLocale(
  locale: Locale,
  storage: LocaleStorage,
): Promise<void> {
  try {
    await storage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // The preference simply does not survive a restart. That is acceptable.
  }
}
