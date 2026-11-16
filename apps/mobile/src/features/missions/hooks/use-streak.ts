import type { StreakCalendarResponse, StreakDetailResponse } from "@aivo/types";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getStreak, getStreakCalendar } from "../api";

/**
 * The state of the streak screen.
 */
export type StreakState = {
  loadState: "loading" | "ready" | "error";
  calendar: StreakCalendarResponse | null;
  streak: StreakDetailResponse | null;
  refresh: () => void;
};

/**
 * The streak of the user.
 *
 * The hook owns the loading and the error. The screen only renders what the
 * hook provides.
 */
export function useStreak(): StreakState {
  const { getToken } = useAuth();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [calendar, setCalendar] = useState<StreakCalendarResponse | null>(null);
  const [streak, setStreak] = useState<StreakDetailResponse | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();

      if (!token) {
        return;
      }

      try {
        const [calendarResult, streakResult] = await Promise.all([
          getStreakCalendar(token),
          getStreak(token),
        ]);

        if (!active) {
          return;
        }

        setCalendar(calendarResult);
        setStreak(streakResult);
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

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, calendar, streak, refresh };
}
