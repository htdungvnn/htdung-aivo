import type { BodyMeasurement } from "@aivo/types";
import {
  formatDate,
  formatWeight,
  formatWeightChange,
  localeTag,
  type Locale,
} from "@aivo/i18n";

/**
 * The history of the weight of the user.
 *
 * The helpers below turn the measurements of the server into the values the
 * two clients show. They never calculate a metric: a value the server could
 * not produce stays `null` and is rendered as missing.
 */

/** The bounds of a plausible weight, in kilograms. */
const WEIGHT_MIN_KG = 20;
const WEIGHT_MAX_KG = 400;

/**
 * The rows of the weight history, newest first.
 *
 * The server returns the measurements oldest first, because a chart needs
 * them in the order they were taken. A history list is read from the bottom
 * up, so the list is reversed here and the chart order is left untouched.
 */
export function historyRows(
  measurements: readonly BodyMeasurement[],
): BodyMeasurement[] {
  return [...measurements].reverse();
}

/**
 * The change of the weight since the previous measurement.
 *
 * @returns The difference in kilograms, or `null` when there is no previous
 * measurement to compare with.
 */
export function changeSinceLast(
  measurements: readonly BodyMeasurement[],
): number | null {
  if (measurements.length < 2) {
    return null;
  }

  const latest = measurements[measurements.length - 1];
  const previous = measurements[measurements.length - 2];

  if (!latest || !previous) {
    return null;
  }

  return latest.weightKg - previous.weightKg;
}

/**
 * The change of the weight since the previous measurement, as a string.
 *
 * The sign is always written out, so a loss is never confused with a gain.
 */
export function changeSinceLastLabel(
  locale: Locale,
  measurements: readonly BodyMeasurement[],
): string | null {
  const change = changeSinceLast(measurements);

  if (change === null) {
    return null;
  }

  return formatWeightChange(locale, change);
}

/**
 * The weight of a measurement, with its unit.
 */
export function weightLabel(
  locale: Locale,
  measurement: BodyMeasurement,
): string {
  return `${formatWeight(locale, measurement.weightKg)} kg`;
}

/**
 * True when a weight is inside the plausible range of a human body.
 *
 * The server enforces the same bounds, so the client only uses this to show
 * the problem before the request leaves the device.
 */
export function isPlausibleWeight(kilograms: number): boolean {
  return kilograms >= WEIGHT_MIN_KG && kilograms <= WEIGHT_MAX_KG;
}

/**
 * The moment of a measurement, as the local date and time of the reader.
 *
 * The moment arrives with its offset, so it is rendered in the timezone of
 * the device and never in the timezone of the server.
 */
export function measuredAtLabel(
  locale: Locale,
  measuredAt: string,
): string {
  return formatDate(locale, measuredAt, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * The local day of a measurement, as `YYYY-MM-DD`.
 *
 * The day is the day of the device of the user, because that is the calendar
 * the user thinks in.
 */
export function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * The moment of a measurement, with the offset of the device.
 *
 * The server needs the offset, because a day of the diary is a day of the
 * user and not a day of the server.
 */
export function measurementMoment(date: Date): string {
  return date.toISOString();
}

/**
 * The locale tag of a locale, re-exported for the clients.
 */
export { localeTag };
