import { DEFAULT_LOCALE, resolveLocale, type Locale } from "@aivo/i18n";

/**
 * The language preference of the Web app.
 *
 * The preference lives in `localStorage` only. It is not synced to the
 * account and it holds no secret.
 */

/** The key the language preference is stored under. */
export const LOCALE_STORAGE_KEY = "aivo.locale";

/**
 * The language the visitor chose.
 *
 * A stored preference always wins. A missing or corrupt preference falls
 * back to the default language of AIVO, which is Vietnamese.
 *
 * The language of the device is deliberately not consulted: AIVO is a
 * Vietnam-first product, so a first visit always speaks Vietnamese until
 * the visitor chooses another language.
 */
export function readStoredLocale(): Locale {
  if (typeof window === "undefined") {
    return DEFAULT_LOCALE;
  }

  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);

    if (stored === null) {
      return DEFAULT_LOCALE;
    }

    return resolveLocale(stored);
  } catch {
    // A browser in private mode can refuse to read the storage.
    return DEFAULT_LOCALE;
  }
}

/** Store the language on the device. */
export function writeStoredLocale(locale: Locale): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // The preference simply does not survive a reload. That is acceptable.
  }
}
