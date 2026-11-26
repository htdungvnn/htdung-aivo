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
  /** The month the calendar shows, as `YYYY-MM`. */
  month: string;
  /** True while another month is loading. */
  isChangingMonth: boolean;
  /** Show the previous month. */
  previousMonth: () => void;
  /** Show the next month. */
  nextMonth: () => void;
  refresh: () => void;
};

/**
 * The month the calendar opens on: the month of the day.
 */
function currentMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");

  return `${year}-${month}`;
}

/**
 * Move a month of `YYYY-MM` by a number of months.
 *
 * The month is moved by hand and not with the clock of the device, so the
 * calendar of the streak never depends on the timezone of the phone.
 */
export function shiftMonth(month: string, delta: number): string {
  const [year, monthOfYear] = month.split("-").map(Number);

  if (!Number.isFinite(year) || !Number.isFinite(monthOfYear)) {
    return month;
  }

  const zeroBased = year * 12 + (monthOfYear - 1) + delta;
  const nextYear = Math.floor(zeroBased / 12);
  const nextMonth = `${(zeroBased % 12) + 1}`.padStart(2, "0");

  return `${nextYear}-${nextMonth}`;
}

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
  const [month, setMonth] = useState<string>(currentMonth);
  const [isChangingMonth, setIsChangingMonth] = useState(false);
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
          getStreakCalendar(token, month),
          getStreak(token),
        ]);

        if (!active) {
          return;
        }

        setCalendar(calendarResult);
        setStreak(streakResult);
        setLoadState("ready");
        // The month arrived: the screen can show it again.
        setIsChangingMonth(false);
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
  }, [getToken, month, nonce]);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  const previousMonth = useCallback(() => {
    setIsChangingMonth(true);
    setMonth((current) => shiftMonth(current, -1));
  }, []);

  const nextMonth = useCallback(() => {
    setIsChangingMonth(true);
    setMonth((current) => shiftMonth(current, 1));
  }, []);

  return {
    loadState,
    calendar,
    streak,
    month,
    isChangingMonth,
    previousMonth,
    nextMonth,
    refresh,
  };
}
