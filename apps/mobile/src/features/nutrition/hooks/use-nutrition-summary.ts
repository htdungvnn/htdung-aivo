import { useCallback, useEffect, useState } from "react";

import type { DashboardMacro, DashboardResponse } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { getDashboard } from "@/features/dashboard/api";
import { useFailureMessage } from "@/features/settings/use-failure-message";

/**
 * The state of the summary of the nutrition of the day.
 */
export type NutritionSummaryState = {
  /** True while the summary is loading. */
  isLoading: boolean;
  /** The calories that were consumed today, when the server sent them. */
  consumedCalories: number | null;
  /** The calorie target of the day, when the server sent it. */
  calorieTarget: number | null;
  /** The progress towards the calorie target, from 0 to 1. */
  calorieProgress: number | null;
  /** The three macros of the day, with the progress the server computed. */
  macros: DashboardMacro[];
  /** The sentence of the last failure, already localized. */
  errorMessage: string | null;
  /** Load the summary again. */
  refresh: () => void;
};

/**
 * The nutrition of the day, as the meal plan screen shows it.
 *
 * The screen never calculates a progress: the dashboard of the server carries
 * the consumed amount, the target and the share that was reached, so the
 * numbers of the plan and the numbers of the Home page can never disagree.
 */
export function useNutritionSummary(): NutritionSummaryState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();

      if (!token) {
        setIsLoading(false);

        return;
      }

      setIsLoading(true);

      try {
        const result = await getDashboard(token, "7d");

        if (!active) {
          return;
        }

        setDashboard(result);
        setErrorMessage(null);
      } catch (caught) {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "nutrition.unableToLoad"));
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce, failureMessage]);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  const today = dashboard?.today ?? null;

  return {
    isLoading,
    consumedCalories: today?.calories.consumedCalories ?? null,
    calorieTarget: today?.calories.calorieTarget ?? null,
    calorieProgress: today?.calories.progress ?? null,
    macros: today?.nutrition.macros ?? [],
    errorMessage,
    refresh,
  };
}
