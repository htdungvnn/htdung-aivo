import type {
  WeeklyReport,
  WeeklyReportListResponse,
  WeeklyReportPreferences,
} from "@aivo/types";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The weekly report client for the AIVO API.
 *
 * The mobile app never calculates a metric, never compares two weeks and
 * never decides whether a value is missing: the server owns every number, so
 * the mobile app and the web app always show the same thing.
 */

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class WeeklyReportApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "WeeklyReportApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toWeeklyReportApiError(
  response: Response,
): Promise<WeeklyReportApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new WeeklyReportApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new WeeklyReportApiError(
    "REPORT_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The timezone of the device.
 *
 * A week of the report is a week of the user, so the app sends the timezone
 * of its own calendar and the server buckets the days accordingly. The
 * server never uses its own timezone.
 */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Read the history of the reports.
 *
 * The server generates the report of the last completed week when it does
 * not exist yet. The generation is idempotent, so opening the screen twice
 * never creates two reports.
 */
export async function getWeeklyReports(
  token: string,
): Promise<WeeklyReportListResponse> {
  const parameters = new URLSearchParams({ tz: deviceTimeZone() });

  const response = await fetch(`${API_BASE_URL}/reports?${parameters}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toWeeklyReportApiError(response);
  }

  return (await response.json()) as WeeklyReportListResponse;
}

/**
 * Read the most recent report.
 *
 * The server generates the report of the last completed week when it does
 * not exist yet, and the generation is idempotent: one report exists per
 * user and per period.
 */
export async function getLatestWeeklyReport(
  token: string,
): Promise<WeeklyReport | null> {
  const parameters = new URLSearchParams({ tz: deviceTimeZone() });

  const response = await fetch(`${API_BASE_URL}/reports/latest?${parameters}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toWeeklyReportApiError(response);
  }

  const body = (await response.json()) as { report: WeeklyReport | null };

  return body.report;
}

/**
 * Read one report.
 */
export async function getWeeklyReport(
  token: string,
  reportId: string,
): Promise<WeeklyReport> {
  const response = await fetch(
    `${API_BASE_URL}/reports/${encodeURIComponent(reportId)}`,
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toWeeklyReportApiError(response);
  }

  const body = (await response.json()) as { report: WeeklyReport };

  return body.report;
}

/**
 * Read the preferences of the report.
 */
export async function getWeeklyReportPreferences(
  token: string,
): Promise<WeeklyReportPreferences> {
  const response = await fetch(`${API_BASE_URL}/reports/preferences`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toWeeklyReportApiError(response);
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
  token: string,
  preferences: WeeklyReportPreferences,
): Promise<WeeklyReportPreferences> {
  const response = await fetch(`${API_BASE_URL}/reports/preferences`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(preferences),
  });

  if (!response.ok) {
    throw await toWeeklyReportApiError(response);
  }

  const body = (await response.json()) as {
    preferences: WeeklyReportPreferences;
  };

  return body.preferences;
}
