import type {
  WeeklyReport,
  WeeklyReportListResponse,
  WeeklyReportPreferences,
} from "@aivo/types";

import { API_BASE_URL, toApiError } from "@/src/lib/api";

/**
 * The weekly report client for the AIVO API.
 *
 * The web app is a UI only: it never calculates a metric, never compares two
 * weeks and never decides whether a value is missing. The server owns every
 * number, so the web and the mobile app always show the same thing.
 */

/**
 * The timezone of the client.
 *
 * A week of the report is a week of the user, so the client sends the
 * timezone of its own calendar and the server buckets the days accordingly.
 * The server never uses its own timezone.
 */
export function clientTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Map a failed response onto a typed error.
 */
async function toWeeklyReportError(response: Response): Promise<Error> {
  return toApiError(response, "REPORT_INTERNAL_ERROR");
}

/**
 * Read the history of the reports.
 *
 * The server generates the report of the last completed week when it does
 * not exist yet. The generation is idempotent, so opening the screen twice
 * never creates two reports.
 */
export async function getWeeklyReports(
  limit?: number,
): Promise<WeeklyReportListResponse> {
  const parameters = new URLSearchParams({ tz: clientTimeZone() });

  if (limit !== undefined) {
    parameters.set("limit", String(limit));
  }

  const response = await fetch(`${API_BASE_URL}/reports?${parameters}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toWeeklyReportError(response);
  }

  return (await response.json()) as WeeklyReportListResponse;
}

/**
 * Read the most recent report.
 *
 * The server generates the report of the last completed week when it does
 * not exist yet, and the generation is idempotent.
 */
export async function getLatestWeeklyReport(): Promise<WeeklyReport | null> {
  const parameters = new URLSearchParams({ tz: clientTimeZone() });

  const response = await fetch(`${API_BASE_URL}/reports/latest?${parameters}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toWeeklyReportError(response);
  }

  const body = (await response.json()) as { report: WeeklyReport | null };

  return body.report;
}

/**
 * Read one report.
 */
export async function getWeeklyReport(reportId: string): Promise<WeeklyReport> {
  const response = await fetch(`${API_BASE_URL}/reports/${reportId}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toWeeklyReportError(response);
  }

  const body = (await response.json()) as { report: WeeklyReport };

  return body.report;
}

/**
 * Read the preferences of the report.
 */
export async function getWeeklyReportPreferences(): Promise<WeeklyReportPreferences> {
  const response = await fetch(`${API_BASE_URL}/reports/preferences`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toWeeklyReportError(response);
  }

  const body = (await response.json()) as {
    preferences: WeeklyReportPreferences;
  };

  return body.preferences;
}

/**
 * Store the preferences of the report.
 */
export async function saveWeeklyReportPreferences(
  preferences: WeeklyReportPreferences,
): Promise<WeeklyReportPreferences> {
  const response = await fetch(`${API_BASE_URL}/reports/preferences`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(preferences),
  });

  if (!response.ok) {
    throw await toWeeklyReportError(response);
  }

  const body = (await response.json()) as {
    preferences: WeeklyReportPreferences;
  };

  return body.preferences;
}
