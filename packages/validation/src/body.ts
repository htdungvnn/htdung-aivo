import { z } from "zod";

import {
  bodyMeasurementInputSchema,
  bodyMeasurementQuerySchema,
  type BodyMeasurementInput,
  type BodyMeasurementQueryInput,
} from "./analysis";

/**
 * The shared validation of the body feature.
 *
 * The body feature stores the measurements of the user. The client sends a
 * weight, the moment of the measurement and the optional measurements; the
 * server decides which day the measurement belongs to.
 */

export {
  bodyMeasurementInputSchema,
  bodyMeasurementQuerySchema,
  type BodyMeasurementInput,
  type BodyMeasurementQueryInput,
};

/**
 * The request body of `POST /body/measurements`.
 *
 * The moment of the measurement must carry an offset, so the server can
 * place the measurement in the right day of the timezone of the user. A
 * moment without an offset is ambiguous and is refused.
 */
export const createBodyMeasurementSchema = bodyMeasurementInputSchema;

/**
 * The query of `GET /body/measurements`.
 */
export const listBodyMeasurementsSchema = bodyMeasurementQuerySchema;

/**
 * The bounds of a plausible measurement.
 *
 * The bounds are the same on the server and in the client, so the client can
 * show the problem before the request leaves the device and the server never
 * accepts a value it would refuse to store.
 */
export const BODY_WEIGHT_MIN_KG = 20;
export const BODY_WEIGHT_MAX_KG = 400;
export const BODY_FAT_MIN_PERCENT = 1;
export const BODY_FAT_MAX_PERCENT = 70;
export const BODY_WAIST_MIN_CM = 30;
export const BODY_WAIST_MAX_CM = 300;

/** The state of the weight form of the body feature. */
export type BodyMeasurementFormState = "idle" | "saving" | "saved" | "error";

/**
 * The optional number of a form field.
 *
 * An empty field is not a zero: it is the absence of a measurement, so it is
 * `null` and the field is simply not sent.
 */
export function parseOptionalNumber(
  value: string,
  bounds: { min: number; max: number },
): number | null | "invalid" {
  const normalized = value.trim().replace(",", ".");

  if (normalized.length === 0) {
    return null;
  }

  const parsed = Number(normalized);

  if (!Number.isFinite(parsed)) {
    return "invalid";
  }

  if (parsed < bounds.min || parsed > bounds.max) {
    return "invalid";
  }

  return parsed;
}
