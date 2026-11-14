import { useCallback, useEffect, useState } from "react";

import type { AnalysisOverview, AnalysisPeriod } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getAnalysisOverview } from "../api";

/**
 * The state of the analysis hook.
 */
export type AnalysisState = {
  /** The overview of the period, when it was loaded. */
  overview: AnalysisOverview | null;
  /** True while the overview is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** The period that is currently shown. */
  period: AnalysisPeriod;
  /** Change the period and load it again. */
  setPeriod: (period: AnalysisPeriod) => void;
  /** Load the overview again. */
  reload: () => void;
};

/**
 * The hook of the analysis overview.
 *
 * The hook owns the loading, the empty and the error states of the screen,
 * so the screen itself stays thin. It never calculates a metric: every number
 * of the overview comes from the server.
 */
export function useAnalysis(): AnalysisState {
  const { getToken } = useAuth();

  const [overview, setOverview] = useState<AnalysisOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [period, setPeriod] = useState<AnalysisPeriod>("30d");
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
      setOverview(await getAnalysisOverview(token, period));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken, period]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads
    // the analysis when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  return {
    overview,
    isLoading,
    hasError,
    period,
    setPeriod,
    reload: () => setReloadToken((token) => token + 1),
  };
}
