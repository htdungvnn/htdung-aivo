/**
 * Unit conversion for the AIVO onboarding flow.
 *
 * The clients measure in the unit system the user picked, but the server
 * stores one canonical unit (centimeters, kilograms). Keeping the conversion
 * in a shared package means the Web app, the Mobile app and the API all agree
 * on what "172 cm" or "78 kg" means, and no client has to reimplement it.
 */

/** The unit systems AIVO supports. */
export type UnitSystem = "METRIC" | "IMPERIAL";

const CENTIMETERS_PER_INCH = 2.54;
const KILOGRAMS_PER_POUND = 0.45359237;

/** Convert centimeters to inches. */
export function toInches(centimeters: number): number {
  return centimeters / CENTIMETERS_PER_INCH;
}

/** Convert inches to centimeters. */
export function toCentimeters(inches: number): number {
  return inches * CENTIMETERS_PER_INCH;
}

/** Convert kilograms to pounds. */
export function toPounds(kilograms: number): number {
  return kilograms / KILOGRAMS_PER_POUND;
}

/** Convert pounds to kilograms. */
export function toKilograms(pounds: number): number {
  return pounds * KILOGRAMS_PER_POUND;
}

/**
 * Round a number to a fixed number of decimals.
 *
 * Floating point conversions produce values such as `78.00000000000001`, so
 * every value that is shown to the user or stored on the server is rounded.
 */
export function round(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Format a height for display.
 *
 * The value is stored in centimeters and converted into the unit system the
 * user selected.
 */
export function formatHeight(centimeters: number, system: UnitSystem): string {
  if (system === "IMPERIAL") {
    const totalInches = Math.round(toInches(centimeters));
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${feet}'${inches}"`;
  }
  return `${Math.round(centimeters)} cm`;
}

/**
 * Format a weight for display.
 */
export function formatWeight(kilograms: number, system: UnitSystem): string {
  if (system === "IMPERIAL") {
    return `${round(toPounds(kilograms), 1)} lb`;
  }
  return `${round(kilograms, 1)} kg`;
}

/**
 * Parse a height the user typed.
 *
 * @returns The height in centimeters, or `null` when the input is not a
 * usable number.
 */
export function parseHeightInput(
  value: string,
  system: UnitSystem,
): number | null {
  const parsed = parseNumber(value);
  if (parsed === null) {
    return null;
  }
  const centimeters = system === "IMPERIAL" ? toCentimeters(parsed) : parsed;
  return round(centimeters, 1);
}

/**
 * Parse a weight the user typed.
 *
 * @returns The weight in kilograms, or `null` when the input is not a usable
 * number.
 */
export function parseWeightInput(
  value: string,
  system: UnitSystem,
): number | null {
  const parsed = parseNumber(value);
  if (parsed === null) {
    return null;
  }
  const kilograms = system === "IMPERIAL" ? toKilograms(parsed) : parsed;
  return round(kilograms, 2);
}

/**
 * Parse a numeric input.
 *
 * The input may use a comma as the decimal separator, because that is how
 * many Vietnamese keyboards behave.
 */
function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}
