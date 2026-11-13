/**
 * The locales AIVO ships in.
 *
 * AIVO is a Vietnam-first product, so Vietnamese is the default and the
 * fallback of every lookup. English is the second locale, and it is the one
 * the copy in the shared content packages was originally written in.
 */

/** A locale AIVO can render in. */
export type Locale = "vi" | "en";

/** The locale every visitor sees until they choose another one. */
export const DEFAULT_LOCALE: Locale = "vi";

/** Every locale AIVO supports, in the order they are offered. */
export const SUPPORTED_LOCALES: readonly Locale[] = ["vi", "en"];

/**
 * Whether a value is one of the supported locales.
 */
export function isLocale(value: unknown): value is Locale {
  return value === "vi" || value === "en";
}

/**
 * Resolve an arbitrary language tag to a supported locale.
 *
 * A device can report anything: `vi`, `vi-VN`, `en-US`, `EN`, or a language
 * AIVO does not speak. The tag is narrowed to its language subtag and matched
 * against the supported locales, so `vi-VN` becomes `vi` and `en-GB` becomes
 * `en`. Anything unknown falls back to the default locale.
 */
export function resolveLocale(value: string | null | undefined): Locale {
  if (!value) {
    return DEFAULT_LOCALE;
  }

  const language = value.trim().toLowerCase().split(/[-_]/)[0];

  return isLocale(language) ? language : DEFAULT_LOCALE;
}

/**
 * The full locale tag used for `Intl` formatters.
 */
export function localeTag(locale: Locale): string {
  return locale === "vi" ? "vi-VN" : "en-US";
}
