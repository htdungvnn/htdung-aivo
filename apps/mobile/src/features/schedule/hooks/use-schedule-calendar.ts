import { useCallback, useEffect, useState } from "react";

import type {
  ScheduleItemType,
  ScheduleWeekResponse,
} from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import {
  createScheduleItem,
  getScheduleWeek,
  moveScheduleItem,
} from "../api";

/**
 * The state of the calendar of the schedule.
 */
export type ScheduleCalendarState = {
  loadState: "loading" | "ready" | "error";
  week: ScheduleWeekResponse | null;
  busy: boolean;
  notice: string | null;
  refresh: () => void;
  add: (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => Promise<boolean>;
  move: (
    itemId: string,
    input: { date: string; startTime: string },
  ) => Promise<boolean>;
};

/**
 * The calendar of the schedule.
 *
 * The hook owns the loading, the saving and the error. The screen only
 * renders what the hook provides, so the screen stays thin.
 *
 * The hook never decides whether an activity fits: the server owns the plan
 * and reports the conflicts the change creates.
 */
export function useScheduleCalendar(): ScheduleCalendarState {
  const { getToken } = useAuth();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [week, setWeek] = useState<ScheduleWeekResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();

      if (!token) {
        return;
      }

      try {
        const result = await getScheduleWeek(token);

        if (!active) {
          return;
        }

        setWeek(result);
        setLoadState("ready");
      } catch {
        if (!active) {
          return;
        }

        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce]);

  const add = useCallback(
    async (input: {
      date: string;
      type: ScheduleItemType;
      title: string;
      startTime: string;
      durationMinutes: number;
    }) => {
      const token = await getToken();

      if (!token) {
        return false;
      }

      setBusy(true);
      setNotice(null);

      try {
        await createScheduleItem(token, input);

        setNonce((current) => current + 1);

        return true;
      } catch {
        return false;
      } finally {
        setBusy(false);
      }
    },
    [getToken],
  );

  const move = useCallback(
    async (
      itemId: string,
      input: { date: string; startTime: string },
    ) => {
      const token = await getToken();

      if (!token) {
        return false;
      }

      setBusy(true);
      setNotice(null);

      try {
        await moveScheduleItem(token, itemId, input.date, input.startTime);

        setNonce((current) => current + 1);

        return true;
      } catch {
        return false;
      } finally {
        setBusy(false);
      }
    },
    [getToken],
  );

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, week, busy, notice, refresh, add, move };
}
