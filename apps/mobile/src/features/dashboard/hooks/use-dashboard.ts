import { useCallback, useEffect, useState } from "react";

import type { DashboardBodyMetric, DashboardResponse } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getDashboard } from "../api";

/**
 * The state of the dashboard hook.
 */
export type DashboardState = {
  /** The dashboard of the period, when it was loaded. */
  dashboard: DashboardResponse | null;
  /** True while the dashboard is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** The period that is currently shown. */
  period: DashboardResponse["period"];
  /** Change the period and load it again. */
  setPeriod: (period: DashboardResponse["period"]) => void;
  /**
   * The metric of the body the chart shows.
   *
   * The metric is a choice of the user, so the hook keeps it and sends it
   * with every load.
   */
  bodyMetric: DashboardBodyMetric | null;
  /** Change the metric of the body and load the dashboard again. */
  setBodyMetric: (metric: DashboardBodyMetric) => void;
  /** Load the dashboard again. */
  reload: () => void;
};

/**
 * The hook of the dashboard.
 *
 * The hook owns the loading, the empty and the error states of the screen,
 * so the screen itself stays thin. It never calculates a metric: every number
 * of the dashboard comes from the server.
 */
export function useDashboard(): DashboardState {
  const { getToken } = useAuth();

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  // The history of the Home page opens on the last week.
  const [period, setPeriod] = useState<DashboardResponse["period"]>("7d");
  const [bodyMetric, setBodyMetric] = useState<DashboardBodyMetric | null>(null);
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
      setDashboard(
        await getDashboard(token, period, bodyMetric ?? undefined),
      );
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken, period, bodyMetric]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads
    // the dashboard when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  return {
    dashboard,
    isLoading,
    hasError,
    period,
    setPeriod,
    bodyMetric,
    setBodyMetric,
    reload: () => setReloadToken((token) => token + 1),
  };
}
