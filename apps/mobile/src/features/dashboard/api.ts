import type { DashboardBodyMetric, DashboardResponse } from "@aivo/types";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The dashboard client for the AIVO API.
 *
 * The mobile app never calculates a metric, a trend or a progress: the server
 * owns every number and the app only renders it.
 */

/**
 * The periods the screen offers: a week and a month. The API still accepts
 * the longer periods, so an old link keeps working.
 */
export const DASHBOARD_PERIODS: DashboardResponse["period"][] = ["7d", "30d"];

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class DashboardApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "DashboardApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toDashboardApiError(response: Response): Promise<DashboardApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new DashboardApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new DashboardApiError(
    "DASHBOARD_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The timezone of the device.
 *
 * A day of the diary is a day of the user, so the app sends the timezone of
 * its own calendar and the server buckets the measurements accordingly.
 */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Read the dashboard.
 *
 * The body metric is a request: the server falls back to the weight when the
 * data of the user does not support the metric the app asked for.
 */
export async function getDashboard(
  token: string,
  period: DashboardResponse["period"],
  bodyMetric?: DashboardBodyMetric,
): Promise<DashboardResponse> {
  const parameters = new URLSearchParams({
    period,
    tz: deviceTimeZone(),
  });

  if (bodyMetric) {
    parameters.set("bodyMetric", bodyMetric);
  }

  const response = await fetch(`${API_BASE_URL}/dashboard?${parameters}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toDashboardApiError(response);
  }

  return (await response.json()) as DashboardResponse;
}
