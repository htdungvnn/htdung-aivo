import type { DailyNutrition, Meal } from "@aivo/types";
import { useCallback, useEffect, useState } from "react";

import { useLocale } from "@/features/settings/locale-provider";

import { useAuth } from "../../auth/hooks/use-auth";
import { deleteMeal, getHistory, getToday } from "../api";

/**
 * The state of the nutrition diary.
 */
export type NutritionDiaryState = {
  loadState: "loading" | "ready" | "error";
  today: DailyNutrition | null;
  meals: Meal[];
  errorMessage: string | null;
  removeMeal: (mealId: string) => Promise<void>;
  refresh: () => void;
};

/**
 * The nutrition of the day and the meals of the day.
 *
 * The hook owns the loading, the error and the refresh. The screen only
 * renders what the hook provides.
 */
export function useNutritionDiary(): NutritionDiaryState {
  const { getToken } = useAuth();
  const { t } = useLocale();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [today, setToday] = useState<DailyNutrition | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const date = new Date().toISOString().slice(0, 10);
        const [daily, history] = await Promise.all([
          getToday(token),
          getHistory(token, date, date),
        ]);

        if (!active) {
          return;
        }
        setToday(daily);
        setMeals(history.meals);
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : t("nutrition.unableToLoad"),
        );
        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce, t]);

  const removeMeal = useCallback(
    async (mealId: string) => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        await deleteMeal(token, mealId);
        setNonce((current) => current + 1);
      } catch (caught) {
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : t("nutrition.unableToRemove"),
        );
      }
    },
    [getToken, t],
  );

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, today, meals, errorMessage, removeMeal, refresh };
}
