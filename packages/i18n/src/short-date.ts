import { localeTag, type Locale } from "./locale";

/**
 * The short label of a date.
 *
 * The axis of a chart only has room for the day and the month, but the order
 * of the two belongs to the locale: a Vietnamese reader reads `07/11` as the
 * seventh of November and an English reader reads `11/07` as the seventh of
 * November too.
 *
 * A label that is not a date is returned as it is, so a relative label like
 * `today` survives.
 */
export function shortDateLabel(locale: Locale, date: string): string {
  const parts = date.split("-");

  if (parts.length !== 3) {
    return date;
  }

  const [, month, day] = parts as [string, string, string];

  if (locale === "vi") {
    return `${day}/${month}`;
  }

  return `${month}/${day}`;
}

/**
 * The full label of a date.
 *
 * The tooltip of a chart shows the whole date, in the order of the locale.
 */
export function longDateLabel(locale: Locale, date: string): string {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat(localeTag(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
    // A date key is a calendar day without a time, so it is formatted in
    // UTC: a runtime west of UTC would otherwise show the previous day.
    timeZone: "UTC",
  }).format(parsed);
}
