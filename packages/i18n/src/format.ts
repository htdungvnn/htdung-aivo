import { localeTag, type Locale } from "./locale";

/**
 * The number and date formatting of AIVO.
 *
 * The clients format numbers through `Intl`, so a weight reads `78` in
 * English and `78` in Vietnamese, but a calorie target reads `1.840` in
 * Vietnamese and `1,840` in English. The separators are part of the locale,
 * not a hardcoded string.
 */

/**
 * Format a number for the given locale.
 */
export function formatNumber(
  locale: Locale,
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(localeTag(locale), options).format(value);
}

/**
 * Format a date for the given locale.
 *
 * A string is accepted so an API timestamp can be formatted without the
 * caller parsing it first.
 */
export function formatDate(
  locale: Locale,
  value: Date | string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(localeTag(locale), options).format(date);
}
