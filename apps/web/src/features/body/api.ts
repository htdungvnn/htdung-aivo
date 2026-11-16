import type {
  BodyMeasurement,
  BodyMeasurementListResponse,
  BodyMeasurementRequest,
} from "@aivo/types";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The body client for the AIVO API.
 *
 * The web app is a UI only: it never calculates a BMI, never decides whether
 * a measurement is plausible and never decides which day a measurement
 * belongs to. It asks the server, and it renders what the server answers.
 */

/** Map a failed response onto a typed body error. */
async function toBodyError(response: Response): Promise<ApiError> {
  return toApiError(response, "BODY_INTERNAL_ERROR" as never);
}

/**
 * Store a measurement of the body.
 *
 * The operation is idempotent on the moment of the measurement, so a retry
 * on a flaky connection never creates a second measurement for the same
 * moment.
 */
export async function createBodyMeasurement(
  input: BodyMeasurementRequest,
): Promise<BodyMeasurement> {
  const response = await fetch(`${API_BASE_URL}/body/measurements`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toBodyError(response);
  }

  return (await response.json()) as BodyMeasurement;
}

/**
 * Read the measurements of the body.
 *
 * The measurements come back oldest first, so a chart can render them in the
 * order they were taken.
 */
export async function listBodyMeasurements(options?: {
  from?: string;
  to?: string;
  limit?: number;
}): Promise<BodyMeasurement[]> {
  const parameters = new URLSearchParams();

  if (options?.from) {
    parameters.set("from", options.from);
  }
  if (options?.to) {
    parameters.set("to", options.to);
  }
  if (options?.limit !== undefined) {
    parameters.set("limit", String(options.limit));
  }

  const query = parameters.toString();
  const response = await fetch(
    `${API_BASE_URL}/body/measurements${query ? `?${query}` : ""}`,
    { credentials: "include" },
  );

  if (!response.ok) {
    throw await toBodyError(response);
  }

  const body = (await response.json()) as BodyMeasurementListResponse;

  return body.measurements;
}

export { ApiError };
