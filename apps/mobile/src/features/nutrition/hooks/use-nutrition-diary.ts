import type { Meal, NutritionDiary } from "@aivo/types";
import { useCallback, useEffect, useState } from "react";

import { useFailureMessage } from "@/features/settings/use-failure-message";

import { useAuth } from "../../auth/hooks/use-auth";
import { deleteMeal, getDiary } from "../api";

/**
 * The state of the nutrition diary.
 */
export type NutritionDiaryState = {
  loadState: "loading" | "ready" | "error";
  diary: NutritionDiary | null;
  meals: Meal[];
  errorMessage: string | null;
  removeMeal: (mealId: string) => Promise<void>;
  refresh: () => void;
};

/**
 * The diary of the day.
 *
 * The hook owns the loading, the error and the refresh. The screen only
 * renders what the hook provides.
 */
export function useNutritionDiary(): NutritionDiaryState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [diary, setDiary] = useState<NutritionDiary | null>(null);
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
        const result = await getDiary(token);

        if (!active) {
          return;
        }
        setDiary(result);
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(failureMessage(caught, "nutrition.unableToLoad"));
        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce, failureMessage]);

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
        setErrorMessage(failureMessage(caught, "nutrition.unableToRemove"));
      }
    },
    [getToken, failureMessage],
  );

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return {
    loadState,
    diary,
    meals: diary?.meals ?? [],
    errorMessage,
    removeMeal,
    refresh,
  };
}
