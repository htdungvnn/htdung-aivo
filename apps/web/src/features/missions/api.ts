import type {
  DailyMissionsResponse,
  StreakCalendarResponse,
  StreakDetailResponse,
} from "@aivo/types";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The missions client for the AIVO API.
 *
 * The web app is a UI only: it never awards XP, never decides whether a day
 * was successful and never changes a streak. The server owns every number.
 */

/**
 * The timezone of the client.
 *
 * A day of the diary is a day of the user, so the client sends the timezone
 * of its own calendar and the server buckets the days accordingly.
 */
export function clientTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Read the missions of the day.
 */
export async function getMissions(): Promise<DailyMissionsResponse> {
  const parameters = new URLSearchParams({ tz: clientTimeZone() });

  const response = await fetch(`${API_BASE_URL}/missions/today?${parameters}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response, "MISSIONS_INTERNAL_ERROR");
  }

  return (await response.json()) as DailyMissionsResponse;
}

/**
 * Read the calendar of the streak.
 */
export async function getStreakCalendar(
  month?: string,
): Promise<StreakCalendarResponse> {
  const parameters = new URLSearchParams({ tz: clientTimeZone() });

  if (month) {
    parameters.set("month", month);
  }

  const response = await fetch(
    `${API_BASE_URL}/missions/calendar?${parameters}`,
    { credentials: "include" },
  );

  if (!response.ok) {
    throw await toApiError(response, "MISSIONS_INTERNAL_ERROR");
  }

  return (await response.json()) as StreakCalendarResponse;
}

/**
 * Read the streak of the user.
 *
 * The endpoint answers with the summary of the streak: the current streak,
 * the longest one, the freezes and the level.
 */
export async function getStreak(): Promise<StreakDetailResponse> {
  const response = await fetch(`${API_BASE_URL}/missions/streak`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response, "MISSIONS_INTERNAL_ERROR");
  }

  return (await response.json()) as StreakDetailResponse;
}

/**
 * Complete a mission by hand.
 */
export async function completeMission(
  missionId: string,
): Promise<DailyMissionsResponse["missions"][number]> {
  const response = await fetch(
    `${API_BASE_URL}/missions/${encodeURIComponent(missionId)}/complete`,
    { method: "POST", credentials: "include" },
  );

  if (!response.ok) {
    throw await toApiError(response, "MISSIONS_INTERNAL_ERROR");
  }

  const body = (await response.json()) as {
    mission: DailyMissionsResponse["missions"][number];
  };

  return body.mission;
}

export { ApiError };
