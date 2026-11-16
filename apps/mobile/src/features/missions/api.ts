import type {
  DailyMission,
  DailyMissionsResponse,
  StreakCalendarResponse,
  StreakDetailResponse,
} from "@aivo/types";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The missions client for the AIVO API.
 *
 * The mobile app never calculates an XP value, a daily goal or a streak:
 * the server owns every number and the app only renders it.
 */

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class MissionsApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "MissionsApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toMissionsApiError(response: Response): Promise<MissionsApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new MissionsApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new MissionsApiError(
    "MISSIONS_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The timezone of the device.
 *
 * A day of the diary is a day of the user, so the app sends the timezone of
 * its own calendar and the server buckets the days accordingly.
 */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Read the missions of the day.
 */
export async function getMissions(
  token: string,
): Promise<DailyMissionsResponse> {
  const parameters = new URLSearchParams({ tz: deviceTimeZone() });

  const response = await fetch(`${API_BASE_URL}/missions/today?${parameters}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toMissionsApiError(response);
  }

  return (await response.json()) as DailyMissionsResponse;
}

/**
 * Read the calendar of the streak.
 */
export async function getStreakCalendar(
  token: string,
  month?: string,
): Promise<StreakCalendarResponse> {
  const parameters = new URLSearchParams({ tz: deviceTimeZone() });

  if (month) {
    parameters.set("month", month);
  }

  const response = await fetch(
    `${API_BASE_URL}/missions/calendar?${parameters}`,
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toMissionsApiError(response);
  }

  return (await response.json()) as StreakCalendarResponse;
}

/**
 * Read the streak of the user.
 *
 * The endpoint answers with the summary of the streak: the current streak,
 * the longest one, the freezes and the level.
 */
export async function getStreak(token: string): Promise<StreakDetailResponse> {
  const response = await fetch(`${API_BASE_URL}/missions/streak`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toMissionsApiError(response);
  }

  return (await response.json()) as StreakDetailResponse;
}

/**
 * Complete a mission by hand.
 */
export async function completeMission(
  token: string,
  missionId: string,
): Promise<DailyMission> {
  const response = await fetch(
    `${API_BASE_URL}/missions/${encodeURIComponent(missionId)}/complete`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    },
  );

  if (!response.ok) {
    throw await toMissionsApiError(response);
  }

  const body = (await response.json()) as { mission: DailyMission };

  return body.mission;
}
