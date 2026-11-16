import type {
  BodyMeasurement,
  BodyMeasurementListResponse,
  BodyMeasurementRequest,
} from "@aivo/types";

import { API_BASE_URL } from "../auth/constants";

/**
 * The body client for the AIVO API.
 *
 * The mobile app is a UI only: it never calculates a BMI, never decides
 * whether a measurement is plausible and never decides which day a
 * measurement belongs to. It asks the server and renders what the server
 * answers.
 */

/** The error thrown when the API returns a non-2xx response. */
export class BodyApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "BodyApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toBodyApiError(response: Response): Promise<BodyApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;
    if (typeof code === "string" && typeof message === "string") {
      return new BodyApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }
  return new BodyApiError(
    "BODY_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * Store a measurement of the body.
 *
 * The operation is idempotent on the moment of the measurement, so a retry
 * on a flaky connection never creates a second measurement for the same
 * moment.
 */
export async function createBodyMeasurement(
  token: string,
  input: BodyMeasurementRequest,
): Promise<BodyMeasurement> {
  const response = await fetch(`${API_BASE_URL}/body/measurements`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toBodyApiError(response);
  }

  return (await response.json()) as BodyMeasurement;
}

/**
 * Read the measurements of the body.
 *
 * The measurements come back oldest first, so a chart can render them in the
 * order they were taken.
 */
export async function listBodyMeasurements(
  token: string,
  options?: { from?: string; to?: string; limit?: number },
): Promise<BodyMeasurement[]> {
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
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toBodyApiError(response);
  }

  const body = (await response.json()) as BodyMeasurementListResponse;

  return body.measurements;
}
