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
 * Format a weight for the given locale.
 *
 * A weight always keeps one decimal, because the difference between two
 * weights is what matters and an integer hides it. The decimal separator
 * follows the locale, so a weight reads `76.5` in English and `76,5` in
 * Vietnamese.
 */
export function formatWeight(locale: Locale, value: number): string {
  return formatNumber(locale, value, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * Format a weight difference for the given locale.
 *
 * The sign is always shown, so a gain and a loss never read the same way.
 */
export function formatWeightChange(locale: Locale, value: number): string {
  const formatted = formatWeight(locale, Math.abs(value));

  if (value > 0) {
    return `+${formatted}`;
  }

  if (value < 0) {
    return `-${formatted}`;
  }

  return formatted;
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
