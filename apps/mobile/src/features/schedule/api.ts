import type {
  ResolveScheduleConflictsResponse,
  ScheduleDayResponse,
  ScheduleItem,
  SchedulePreferences,
  ScheduleWeekResponse,
} from "@aivo/types";

import { boundedFetch } from "@/features/api/bounded-fetch";

/**
 * The schedule client for the AIVO API.
 *
 * The mobile app never places an activity, never compares two days and
 * never decides whether an activity is missed: the server owns the plan, the
 * numbers and the reasons, so the mobile app and the web app always show
 * the same day.
 *
 * Every call carries a deadline, so a screen never waits for ever: the user
 * presses a button and the interface always comes back.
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
  options: { explain?: boolean } = {},
): Promise<ScheduleDayResponse> {
  const parameters = new URLSearchParams({ tz: deviceTimeZone() });

  // Only the Schedule screen starts the AI notes of the day, once a day.
  if (options.explain) {
    parameters.set("explain", "true");
  }

  const response = await boundedFetch(`/schedule/today?${parameters}`, {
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

  const response = await boundedFetch(`/schedule/week?${parameters}`, {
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
  const response = await boundedFetch("/schedule/preferences", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toScheduleApiError(response);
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
  token: string,
  preferences: Partial<SchedulePreferences>,
): Promise<SchedulePreferences> {
  const response = await boundedFetch("/schedule/preferences", {
    method: "PUT",
    headers: {
      authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(preferences),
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
 * Add an activity to the schedule.
 *
 * The answer carries the conflicts the activity creates and the suggestion of
 * the engine, so the user decides instead of being corrected.
 */
export async function createScheduleItem(
  token: string,
  input: {
    date: string;
    type: ScheduleItem["type"];
    title: string;
    description?: string;
    startTime: string;
    durationMinutes: number;
  },
): Promise<ScheduleItemMutation> {
  const response = await boundedFetch("/schedule/items", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  return (await response.json()) as ScheduleItemMutation;
}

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
  const response = await boundedFetch(
    `/schedule/items/${encodeURIComponent(itemId)}`,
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
  const response = await boundedFetch(
    `/schedule/items/${encodeURIComponent(itemId)}/move`,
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
 * Swap the dish of a meal. The data is read first; a model writes a new
 * dish only when the data ran out.
 */
export async function swapScheduleMeal(
  token: string,
  itemId: string,
): Promise<ScheduleItemMutation> {
  const response = await boundedFetch(
    `/schedule/items/${encodeURIComponent(itemId)}/swap-meal`,
    { method: "POST", headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  return (await response.json()) as ScheduleItemMutation;
}

/**
 * Swap one exercise of a workout. The engine of the server picks the
 * replacement; no model is called.
 */
export async function swapScheduleExercise(
  token: string,
  itemId: string,
  exerciseId: string,
): Promise<ScheduleItemMutation> {
  const response = await boundedFetch(
    `/schedule/items/${encodeURIComponent(itemId)}/swap-exercise`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ exerciseId }),
    },
  );

  if (!response.ok) {
    throw await toScheduleApiError(response);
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
  token: string,
  itemId: string,
  reason?: "BUSY" | "TIRED" | "SORE" | "UNMOTIVATED" | "OTHER",
): Promise<ScheduleItemMutation> {
  const response = await boundedFetch(
    `/schedule/items/${encodeURIComponent(itemId)}/skip`,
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

/**
 * Resolve the conflicts of a day of the schedule.
 *
 * The client names the day and the server decides what moves: the times are
 * never sent by the client, so the day can never be moved into a moment the
 * user is not free.
 */
export async function resolveScheduleConflicts(
  token: string,
  date: string,
): Promise<ResolveScheduleConflictsResponse> {
  const response = await boundedFetch("/schedule/conflicts/resolve", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ date, tz: deviceTimeZone() }),
  });

  if (!response.ok) {
    throw await toScheduleApiError(response);
  }

  return (await response.json()) as ResolveScheduleConflictsResponse;
}
