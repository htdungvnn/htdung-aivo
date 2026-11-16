/**
 * Shared body measurement contracts for AIVO.
 *
 * The body feature owns the history of the weight of the user. The API stores
 * the measurements and the deterministic engine turns them into the BMI, the
 * trends and the body metrics of the dashboard and of the analysis.
 *
 * A missing measurement is always `null`. A measurement that was never taken
 * must never be reported as `0`, because a zero reads as a measurement.
 */

/**
 * One measurement of the body.
 *
 * The measurements are always stored in metric units, regardless of the unit
 * system the user picked. The clients convert on the way in and on the way
 * out.
 */
export type BodyMeasurement = {
  /** The identifier of the measurement. */
  id: string;
  /** The weight, in kilograms. */
  weightKg: number;
  /** The share of the body that is fat, when the user reported one. */
  bodyFatPercent: number | null;
  /** The measurement of the waist, in centimeters, when the user reported one. */
  waistCm: number | null;
  /** The moment of the measurement, with its offset. */
  measuredAt: string;
  /** The moment the measurement was stored. */
  createdAt: string;
};

/** The request body of `POST /body/measurements`. */
export type BodyMeasurementRequest = {
  /** The weight, in kilograms. */
  weightKg: number;
  /** The moment of the measurement, with its offset. */
  measuredAt: string;
  /** The share of the body that is fat, when the user knows it. */
  bodyFatPercent?: number;
  /** The measurement of the waist, in centimeters. */
  waistCm?: number;
};

/** The response of `GET /body/measurements`. */
export type BodyMeasurementListResponse = {
  /** The measurements of the user, oldest first. */
  measurements: BodyMeasurement[];
};

/**
 * Stable, public body error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `BODY_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type BodyErrorCode = "INVALID_REQUEST" | "BODY_INTERNAL_ERROR";
