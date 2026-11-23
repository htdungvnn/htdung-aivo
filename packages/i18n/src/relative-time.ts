import type { TranslationKey } from "./dictionaries";
import type { Locale } from "./locale";

/**
 * The relative time of AIVO.
 *
 * A list of conversations shows when a conversation happened, and "2 hours
 * ago" reads faster than a date. The helper only names the distance between
 * two moments: it never calculates a metric, and it never reads a clock of
 * its own, because the caller decides which moment is "now".
 */

/** The moment the reference is compared against. */
export type RelativeTimeInput = Date | string | number;

/**
 * The relative time of a moment, as a translation key and its variables.
 *
 * The result is a key and its values, so the sentence is written in the
 * language of the visitor. A moment in the future falls back to "just now",
 * because a conversation never starts in the future.
 */
export function relativeTimeKey(
  _locale: Locale,
  moment: RelativeTimeInput,
  now: Date = new Date(),
): { key: TranslationKey; vars?: Record<string, string | number> } {
  const parsed = moment instanceof Date ? moment : new Date(moment);

  if (Number.isNaN(parsed.getTime())) {
    return { key: "common.time.now" };
  }

  const minutes = Math.floor((now.getTime() - parsed.getTime()) / 60_000);

  if (minutes < 1) {
    return { key: "common.time.now" };
  }

  if (minutes < 60) {
    return { key: "common.time.minutesAgo", vars: { minutes } };
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return { key: "common.time.hoursAgo", vars: { hours } };
  }

  return { key: "common.time.daysAgo", vars: { days: Math.floor(hours / 24) } };
}
