import type { DashboardBodyMetric, DashboardResponse } from "@aivo/types";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The dashboard client for the AIVO API.
 *
 * The web app is a UI only: it never calculates a metric, a trend or a
 * progress. The server owns the numbers, the client renders them.
 */

/**
 * The periods the dashboard offers: a week and a month. The API still
 * accepts the longer periods, so an old link keeps working.
 */
export const DASHBOARD_PERIODS: DashboardResponse["period"][] = ["7d", "30d"];

/**
 * The timezone of the client.
 *
 * A day of the diary is a day of the user, so the client sends the timezone
 * of its own calendar and the server buckets the measurements accordingly.
 */
export function clientTimeZone(): string {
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
 * data of the user does not support the metric the client asked for.
 */
export async function getDashboard(
  period: DashboardResponse["period"],
  bodyMetric?: DashboardBodyMetric,
): Promise<DashboardResponse> {
  const parameters = new URLSearchParams({
    period,
    tz: clientTimeZone(),
  });

  if (bodyMetric) {
    parameters.set("bodyMetric", bodyMetric);
  }

  const response = await fetch(`${API_BASE_URL}/dashboard?${parameters}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response, "DASHBOARD_INTERNAL_ERROR");
  }

  return (await response.json()) as DashboardResponse;
}

export { ApiError };
