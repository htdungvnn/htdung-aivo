import { useCallback, useEffect, useState } from "react";

import type {
  DailyMission,
  DailyMissionsResponse,
  DashboardResponse,
  Meal,
  ScheduleDayResponse,
  StreakDay,
} from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { completeMission, getMissions, getStreakCalendar } from "@/features/missions/api";
import { getHistory } from "@/features/nutrition/api";
import { getScheduleToday } from "@/features/schedule/api";
import { getWeeklyReports } from "@/features/weekly-report/api";

import { getDashboard } from "../../api";

/**
 * The state of the Home page.
 */
export type HomeDataState = {
  /** The dashboard of the period, when it was loaded. */
  dashboard: DashboardResponse | null;
  /** The missions of the day, when they were loaded. */
  missions: DailyMissionsResponse | null;
  /** The plan of the day, when it was loaded. */
  day: ScheduleDayResponse | null;
  /** The meals of today, when they were loaded. */
  meals: Meal[];
  /** The days of the streak of the last week. */
  weekDays: StreakDay[];
  /** True when a weekly report exists, so the page can offer the report. */
  hasWeeklyReport: boolean;
  /** True while the data is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** The mission that is being completed. */
  pendingId: string | null;
  /** Load the data again. */
  reload: () => void;
  /** Complete a mission by hand. */
  complete: (mission: DailyMission) => Promise<void>;
};

/**
 * The state of the period of the dashboard.
 */
export type HomePeriodState = {
  /** The period that is currently shown. */
  period: DashboardResponse["period"];
  /** Change the period and load it again. */
  setPeriod: (period: DashboardResponse["period"]) => void;
  /** The metric of the body the chart shows. */
  bodyMetric: "weight" | "bmi" | null;
  /** Change the metric of the body and load the dashboard again. */
  setBodyMetric: (metric: "weight" | "bmi") => void;
};

/**
 * The hook of the Home page.
 *
 * The hook owns the loading, the empty and the error states of the page, so
 * the screen itself stays thin. It never calculates a metric: every number
 * comes from the server.
 *
 * The page reads five sources in parallel: the dashboard of the period, the
 * missions of the day, the plan of the day, the meals of the day and the
 * calendar of the streak. A source that fails does not take the whole page
 * down, so the page always shows what it could read.
 */
export function useHomeData(): HomeDataState & HomePeriodState {
  const { getToken } = useAuth();

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [missions, setMissions] = useState<DailyMissionsResponse | null>(null);
  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [weekDays, setWeekDays] = useState<StreakDay[]>([]);
  const [hasWeeklyReport, setHasWeeklyReport] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // The history of the Home page opens on the last week.
  const [period, setPeriod] = useState<DashboardResponse["period"]>("7d");
  const [bodyMetric, setBodyMetric] = useState<"weight" | "bmi" | null>(null);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);
      setHasError(true);

      return;
    }

    setIsLoading(true);
    setHasError(false);

    const today = new Date().toISOString().slice(0, 10);

    try {
      const [
        dashboardResult,
        missionsResult,
        dayResult,
        mealsResult,
        calendarResult,
        reportsResult,
      ] = await Promise.all([
        getDashboard(token, period, bodyMetric ?? undefined),
        // A source that fails must not take the whole page down, so every
        // read but the dashboard settles on its own.
        getMissions(token).catch(() => null),
        getScheduleToday(token).catch(() => null),
        getHistory(token, today, today).catch(() => null),
        getStreakCalendar(token).catch(() => null),
        getWeeklyReports(token).catch(() => null),
      ]);

      setDashboard(dashboardResult);
      setMissions(missionsResult);
      setDay(dayResult);
      setMeals(mealsResult?.meals ?? []);
      setWeekDays(lastWeekDays(calendarResult?.days ?? []));
      setHasWeeklyReport((reportsResult?.reports.length ?? 0) > 0);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken, period, bodyMetric]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the page reads the
    // data when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  const complete = useCallback(
    async (mission: DailyMission) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setPendingId(mission.id);

      try {
        const updated = await completeMission(token, mission.id);

        setMissions((current) =>
          current
            ? {
                ...current,
                missions: current.missions.map((candidate) =>
                  candidate.id === updated.id ? updated : candidate,
                ),
              }
            : current,
        );
      } catch {
        // The failure is silent on purpose: the mission keeps its state and
        // the user can try again.
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  return {
    dashboard,
    missions,
    day,
    meals,
    weekDays,
    hasWeeklyReport,
    isLoading,
    hasError,
    pendingId,
    period,
    setPeriod,
    bodyMetric,
    setBodyMetric,
    reload: () => setReloadToken((token) => token + 1),
    complete,
  };
}

/**
 * The last seven days of the calendar of the streak.
 *
 * The calendar of the streak is a month view that ends on the current day,
 * so the last seven entries of it are the week the page shows.
 */
function lastWeekDays(days: StreakDay[]): StreakDay[] {
  return days.slice(-7);
}
