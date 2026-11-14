import { useCallback, useEffect, useState } from "react";

import type {
  ScheduleDayResponse,
  ScheduleItem,
  ScheduleSuggestion,
  ScheduleWeekResponse,
} from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import {
  getScheduleToday,
  getScheduleWeek,
  skipScheduleItem,
  updateScheduleItem,
} from "../api";

/**
 * The state of the schedule of the day.
 */
export type ScheduleTodayState = {
  /** The day, when it was loaded. */
  day: ScheduleDayResponse | null;
  /** True while the day is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** The activity that is being changed, when one is. */
  pendingId: string | null;
  /** The suggestion of the engine, when there is one. */
  suggestion: ScheduleSuggestion | null;
  /** Load the day again. */
  reload: () => void;
  /** Mark an activity as completed. */
  complete: (item: ScheduleItem) => Promise<void>;
  /** Skip an activity and record the reason. */
  skip: (
    item: ScheduleItem,
    reason?: "BUSY" | "TIRED" | "SORE" | "UNMOTIVATED" | "OTHER",
  ) => Promise<void>;
};

/**
 * The hook of the schedule of the day.
 *
 * The hook owns the loading, the empty and the error states, so the screen
 * itself stays thin. It never places an activity and never decides whether
 * an activity is missed: every number comes from the server.
 */
export function useScheduleToday(): ScheduleTodayState {
  const { getToken } = useAuth();

  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<ScheduleSuggestion | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);
      setHasError(true);

      return;
    }

    setIsLoading(true);
    setHasError(false);

    try {
      setDay(await getScheduleToday(token));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads the
    // day when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  const complete = useCallback(
    async (item: ScheduleItem) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setPendingId(item.id);

      try {
        const result = await updateScheduleItem(token, item.id, {
          status: "COMPLETED",
        });

        setDay((current) =>
          current
            ? {
                ...current,
                items: current.items.map((candidate) =>
                  candidate.id === result.item.id ? result.item : candidate,
                ),
              }
            : current,
        );
      } catch {
        // The activity keeps its state and the user can try again: a failed
        // tap never shows a banner.
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  const skip = useCallback(
    async (
      item: ScheduleItem,
      reason?: "BUSY" | "TIRED" | "SORE" | "UNMOTIVATED" | "OTHER",
    ) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setPendingId(item.id);

      try {
        const result = await skipScheduleItem(token, item.id, reason);

        setDay((current) =>
          current
            ? {
                ...current,
                items: current.items.map((candidate) =>
                  candidate.id === result.item.id ? result.item : candidate,
                ),
              }
            : current,
        );

        setSuggestion(result.suggestion);
      } catch {
        // The activity keeps its state and the user can try again.
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  return {
    day,
    isLoading,
    hasError,
    pendingId,
    suggestion,
    reload: () => setReloadToken((token) => token + 1),
    complete,
    skip,
  };
}

/**
 * The state of the schedule of the week.
 */
export type ScheduleWeekState = {
  /** The week, when it was loaded. */
  week: ScheduleWeekResponse | null;
  /** True while the week is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** Load the week again. */
  reload: () => void;
};

/**
 * The hook of the schedule of the week.
 */
export function useScheduleWeek(): ScheduleWeekState {
  const { getToken } = useAuth();

  const [week, setWeek] = useState<ScheduleWeekResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);
      setHasError(true);

      return;
    }

    setIsLoading(true);
    setHasError(false);

    try {
      setWeek(await getScheduleWeek(token));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  return {
    week,
    isLoading,
    hasError,
    reload: () => setReloadToken((token) => token + 1),
  };
}
