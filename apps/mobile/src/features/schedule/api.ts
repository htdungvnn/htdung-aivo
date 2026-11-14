import type {
  ScheduleDayResponse,
  ScheduleItem,
  SchedulePreferences,
  ScheduleWeekResponse,
} from "@aivo/types";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The schedule client for the AIVO API.
 *
 * The mobile app never places an activity, never compares two days and
 * never decides whether an activity is missed: the server owns the plan, the
 * numbers and the reasons, so the mobile app and the web app always show
 * the same day.
 */

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class ScheduleApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ScheduleApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toScheduleApiError(response: Response): Promise<ScheduleApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new ScheduleApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new ScheduleApiError(
    "SCHEDULE_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The timezone of the device.
 *
 * A day of the schedule is a day of the user, so the app sends the timezone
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
 * Read the schedule of the day.
 */
export async function getScheduleToday(
  token: string,
): Promise<ScheduleDayResponse> {
  const parameters = new URLSearchParams({ tz: deviceTimeZone() });

  const response = await fetch(`${API_BASE_URL}/schedule/today?${parameters}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  return (await response.json()) as ScheduleDayResponse;
}

/**
 * Read the schedule of the week.
 *
 * The week starts on the Monday of the week of the user, unless the client
 * asks for another first day.
 */
export async function getScheduleWeek(
  token: string,
  from?: string,
): Promise<ScheduleWeekResponse> {
  const parameters = new URLSearchParams({ tz: deviceTimeZone() });

  if (from) {
    parameters.set("from", from);
  }

  const response = await fetch(`${API_BASE_URL}/schedule/week?${parameters}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  return (await response.json()) as ScheduleWeekResponse;
}

/**
 * Read the preferences of the schedule.
 */
export async function getSchedulePreferences(
  token: string,
): Promise<SchedulePreferences> {
  const response = await fetch(`${API_BASE_URL}/schedule/preferences`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  const body = (await response.json()) as { preferences: SchedulePreferences };

  return body.preferences;
}

/**
 * The answer of an endpoint that changes one activity.
 */
export type ScheduleItemMutation = {
  item: ScheduleItem;
  conflicts: ScheduleDayResponse["conflicts"];
  suggestion: { startTime: string; endTime: string } | null;
};

/**
 * Update one activity of the schedule.
 */
export async function updateScheduleItem(
  token: string,
  itemId: string,
  changes: {
    status?: ScheduleItem["status"];
    startTime?: string;
    durationMinutes?: number;
    title?: string;
    isLocked?: boolean;
  },
): Promise<ScheduleItemMutation> {
  const response = await fetch(
    `${API_BASE_URL}/schedule/items/${encodeURIComponent(itemId)}`,
    {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(changes),
    },
  );

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  const body = (await response.json()) as {
    item: ScheduleItem;
    conflicts: ScheduleDayResponse["conflicts"];
  };

  return { ...body, suggestion: null };
}

/**
 * Move one activity of the schedule to another day or another moment.
 */
export async function moveScheduleItem(
  token: string,
  itemId: string,
  date: string,
  startTime: string,
): Promise<ScheduleItemMutation> {
  const response = await fetch(
    `${API_BASE_URL}/schedule/items/${encodeURIComponent(itemId)}/move`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ date, startTime }),
    },
  );

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  const body = (await response.json()) as {
    item: ScheduleItem;
    conflicts: ScheduleDayResponse["conflicts"];
  };

  return { ...body, suggestion: null };
}

/**
 * Skip one activity of the schedule.
 *
 * The answer carries the suggestion of the engine: a skipped activity is
 * never moved on its own, the user decides.
 */
export async function skipScheduleItem(
  token: string,
  itemId: string,
  reason?: "BUSY" | "TIRED" | "SORE" | "UNMOTIVATED" | "OTHER",
): Promise<ScheduleItemMutation> {
  const response = await fetch(
    `${API_BASE_URL}/schedule/items/${encodeURIComponent(itemId)}/skip`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(reason ? { reason } : {}),
    },
  );

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  return (await response.json()) as ScheduleItemMutation;
}
