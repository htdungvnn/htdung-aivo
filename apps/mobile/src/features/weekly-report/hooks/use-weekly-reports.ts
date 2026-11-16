import { useCallback, useEffect, useState } from "react";

import type {
  WeeklyReport,
  WeeklyReportListItem,
} from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getLatestWeeklyReport, getWeeklyReport, getWeeklyReports } from "../api";

/**
 * The state of the history of the weekly reports.
 */
export type WeeklyReportsState = {
  /** The reports of the history, when they were loaded. */
  reports: WeeklyReportListItem[];
  /**
   * The most recent report, when it was loaded.
   *
   * The server generates the report of the last completed week when it does
   * not exist yet, so the screen always opens on the week that just ended.
   */
  latest: WeeklyReport | null;
  /** True while the history is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** Load the history again. */
  reload: () => void;
};

/**
 * The state of one weekly report.
 */
export type WeeklyReportState = {
  /** The report, when it was loaded. */
  report: WeeklyReport | null;
  /** True while the report is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** Load the report again. */
  reload: () => void;
};

/**
 * The hook of the history of the weekly reports.
 *
 * The hook owns the loading, the empty and the error states of the screen,
 * so the screen itself stays thin. It never calculates a metric and never
 * decides whether a value is missing: every number comes from the server.
 */
export function useWeeklyReports(): WeeklyReportsState {
  const { getToken } = useAuth();

  const [reports, setReports] = useState<WeeklyReportListItem[]>([]);
  const [latest, setLatest] = useState<WeeklyReport | null>(null);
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
      const result = await getWeeklyReports(token);

      setReports(result.reports);

      /*
       * The latest report is a separate read: a failure of it must never
       * hide the history the user came for.
       */
      try {
        setLatest(await getLatestWeeklyReport(token));
      } catch {
        setLatest(null);
      }
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads the
    // history when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  return {
    reports,
    latest,
    isLoading,
    hasError,
    reload: () => setReloadToken((token) => token + 1),
  };
}

/**
 * The hook of one weekly report.
 */
export function useWeeklyReport(reportId: string): WeeklyReportState {
  const { getToken } = useAuth();

  const [report, setReport] = useState<WeeklyReport | null>(null);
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
      setReport(await getWeeklyReport(token, reportId));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken, reportId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  return {
    report,
    isLoading,
    hasError,
    reload: () => setReloadToken((token) => token + 1),
  };
}
