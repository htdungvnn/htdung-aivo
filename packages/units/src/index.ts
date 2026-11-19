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

/** A body measurement the onboarding and the settings ask for. */
export type MeasurementKind = "HEIGHT" | "WEIGHT";

/**
 * How a measurement is entered in a unit system.
 *
 * The server stores centimeters and kilograms. A stepper shows and steps the
 * value in the unit of the user, and converts it back before it is saved, so
 * a user who enters 150 lb is never stored as 150 kg.
 */
export type MeasurementField = {
  unit: "cm" | "in" | "kg" | "lb";
  /** The smallest value a stepper accepts, in the displayed unit. */
  min: number;
  /** The largest value a stepper accepts, in the displayed unit. */
  max: number;
  /** A typical value, in the displayed unit, to start an empty stepper. */
  typical: number;
  /** A stored value (cm or kg) in the displayed unit, rounded to a whole. */
  toDisplay: (stored: number) => number;
  /** A displayed value back to the stored unit (cm or kg). */
  fromDisplay: (displayed: number) => number;
};

/** The bounds and the typical value of a measurement, in the stored unit. */
const MEASUREMENT_RANGES: Record<
  MeasurementKind,
  { min: number; max: number; typical: number }
> = {
  HEIGHT: { min: 100, max: 250, typical: 165 },
  WEIGHT: { min: 30, max: 300, typical: 60 },
};

/**
 * The field of a measurement in a unit system.
 */
export function measurementField(
  kind: MeasurementKind,
  system: UnitSystem,
): MeasurementField {
  const range = MEASUREMENT_RANGES[kind];

  if (system === "METRIC") {
    return {
      unit: kind === "HEIGHT" ? "cm" : "kg",
      ...range,
      toDisplay: (stored) => stored,
      fromDisplay: (displayed) => displayed,
    };
  }

  const toImperial = kind === "HEIGHT" ? toInches : toPounds;
  const toStored = kind === "HEIGHT" ? toCentimeters : toKilograms;
  // A height is stored to the millimetre, a weight to ten grams.
  const storedDecimals = kind === "HEIGHT" ? 1 : 2;

  return {
    unit: kind === "HEIGHT" ? "in" : "lb",
    min: Math.ceil(toImperial(range.min)),
    max: Math.floor(toImperial(range.max)),
    typical: Math.round(toImperial(range.typical)),
    toDisplay: (stored) => Math.round(toImperial(stored)),
    fromDisplay: (displayed) => round(toStored(displayed), storedDecimals),
  };
}
