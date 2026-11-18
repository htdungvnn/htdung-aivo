import type {
  ScheduleDayResponse,
  ScheduleItem,
  SchedulePreferences,
  ScheduleWeekResponse,
} from "@aivo/types";

import { API_BASE_URL, toApiError } from "@/src/lib/api";

/**
 * The schedule client for the AIVO API.
 *
 * The web app is a UI only: it never places an activity, never compares two
 * days and never decides whether an activity is missed. The server owns the
 * plan, the numbers and the reasons, so the web and the mobile app always
 * show the same day.
 */

/**
 * The timezone of the client.
 *
 * A day of the schedule is a day of the user, so the client sends the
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
async function toScheduleError(response: Response): Promise<Error> {
  return toApiError(response, "SCHEDULE_INTERNAL_ERROR");
}

/**
 * Read the schedule of the day.
 *
 * @param options.explain `true` from the Schedule screen only: it is the one
 * screen that may start the AI notes of the day, once a day.
 */
export async function getScheduleToday(
  options: { explain?: boolean } = {},
): Promise<ScheduleDayResponse> {
  const parameters = new URLSearchParams({ tz: clientTimeZone() });

  if (options.explain) {
    parameters.set("explain", "true");
  }

  const response = await fetch(`${API_BASE_URL}/schedule/today?${parameters}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toScheduleError(response);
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
  from?: string,
): Promise<ScheduleWeekResponse> {
  const parameters = new URLSearchParams({ tz: clientTimeZone() });

  if (from) {
    parameters.set("from", from);
  }

  const response = await fetch(`${API_BASE_URL}/schedule/week?${parameters}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toScheduleError(response);
  }

  return (await response.json()) as ScheduleWeekResponse;
}

/**
 * Read the preferences of the schedule.
 */
export async function getSchedulePreferences(): Promise<SchedulePreferences> {
  const response = await fetch(`${API_BASE_URL}/schedule/preferences`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toScheduleError(response);
  }

  const body = (await response.json()) as { preferences: SchedulePreferences };

  return body.preferences;
}

/**
 * Store the preferences of the schedule.
 *
 * Only the fields the client sends are changed, so the screen never
 * overwrites a preference it never read.
 */
export async function saveSchedulePreferences(
  preferences: Partial<SchedulePreferences>,
): Promise<SchedulePreferences> {
  const response = await fetch(`${API_BASE_URL}/schedule/preferences`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(preferences),
  });

  if (!response.ok) {
    throw await toScheduleError(response);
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
 * Add an activity to the schedule.
 *
 * The answer carries the conflicts the activity creates and the suggestion of
 * the engine, so the user decides instead of being corrected.
 */
export async function createScheduleItem(
  input: {
    date: string;
    type: ScheduleItem["type"];
    title: string;
    description?: string;
    startTime: string;
    durationMinutes: number;
  },
): Promise<ScheduleItemMutation> {
  const response = await fetch(`${API_BASE_URL}/schedule/items`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toScheduleError(response);
  }

  return (await response.json()) as ScheduleItemMutation;
}

/**
 * Update one activity of the schedule.
 */
export async function updateScheduleItem(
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
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    },
  );

  if (!response.ok) {
    throw await toScheduleError(response);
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
  itemId: string,
  date: string,
  startTime: string,
): Promise<ScheduleItemMutation> {
  const response = await fetch(
    `${API_BASE_URL}/schedule/items/${encodeURIComponent(itemId)}/move`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, startTime }),
    },
  );

  if (!response.ok) {
    throw await toScheduleError(response);
  }

  const body = (await response.json()) as {
    item: ScheduleItem;
    conflicts: ScheduleDayResponse["conflicts"];
  };

  return { ...body, suggestion: null };
}

/**
 * Swap the dish of a meal. The data is read first; a model writes a new
 * dish only when the data ran out.
 */
export async function swapScheduleMeal(
  itemId: string,
): Promise<ScheduleItemMutation> {
  const response = await fetch(
    `${API_BASE_URL}/schedule/items/${encodeURIComponent(itemId)}/swap-meal`,
    { method: "POST", credentials: "include" },
  );

  if (!response.ok) {
    throw await toScheduleError(response);
  }

  return (await response.json()) as ScheduleItemMutation;
}

/**
 * Swap one exercise of a workout. The engine of the server picks the
 * replacement; no model is called.
 */
export async function swapScheduleExercise(
  itemId: string,
  exerciseId: string,
): Promise<ScheduleItemMutation> {
  const response = await fetch(
    `${API_BASE_URL}/schedule/items/${encodeURIComponent(itemId)}/swap-exercise`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId }),
    },
  );

  if (!response.ok) {
    throw await toScheduleError(response);
  }

  return (await response.json()) as ScheduleItemMutation;
}

/**
 * Skip one activity of the schedule.
 *
 * The answer carries the suggestion of the engine: a skipped activity is
 * never moved on its own, the user decides.
 */
export async function skipScheduleItem(
  itemId: string,
  reason?: "BUSY" | "TIRED" | "SORE" | "UNMOTIVATED" | "OTHER",
): Promise<ScheduleItemMutation> {
  const response = await fetch(
    `${API_BASE_URL}/schedule/items/${encodeURIComponent(itemId)}/skip`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reason ? { reason } : {}),
    },
  );

  if (!response.ok) {
    throw await toScheduleError(response);
  }

  return (await response.json()) as ScheduleItemMutation;
}
