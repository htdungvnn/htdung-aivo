import type { Meal, MealType } from "@aivo/types";
import {
  dayRangeOf,
  mealFoodInputs,
  shiftDayKey,
  utcDayKey,
} from "@aivo/nutrition-content";
import { useCallback, useEffect, useState } from "react";

import { useFailureMessage } from "@/features/settings/use-failure-message";

import { useAuth } from "../../auth/hooks/use-auth";
import { getHistory, updateMeal } from "../api";

/**
 * The state of the meal history.
 */
export type MealHistoryState = {
  loadState: "loading" | "ready" | "error";
  /** The meals of the window the user asked for. */
  meals: Meal[];
  errorMessage: string | null;
  /** The last day of the window, as `YYYY-MM-DD`. */
  endDay: string;
  /** The first day of the window, as `YYYY-MM-DD`. */
  fromDay: string;
  /** The number of days of the window. */
  spanDays: number;
  setSpanDays: (days: number) => void;
  previousWindow: () => void;
  nextWindow: () => void;
  refresh: () => void;
  /**
   * Move a meal to another slot of the day.
   *
   * The foods of the meal are sent again, so the diary of the day always
   * matches the meal the user sees.
   */
  moveMeal: (meal: Meal, type: MealType) => Promise<void>;
  /** The meal that is being moved, when one is. */
  movingMealId: string | null;
};

/**
 * The meal history of the mobile app.
 *
 * The hook owns the window and the load. The screen only renders what the
 * hook provides.
 */
export function useMealHistory(): MealHistoryState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [spanDays, setSpanDaysState] = useState(7);
  const [endDay, setEndDay] = useState(() => utcDayKey(new Date()));
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [meals, setMeals] = useState<Meal[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const range = dayRangeOf(spanDays, endDay);

  useEffect(() => {
    let active = true;

    const run = async () => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setLoadState("loading");

      try {
        const result = await getHistory(token, range.from, range.to);

        if (!active) {
          return;
        }

        setMeals(result.meals);
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "nutrition.history.failed"));
        setLoadState("error");
      }
    };

    void run();

    return () => {
      active = false;
    };
  }, [getToken, range.from, range.to, failureMessage, nonce]);

  const setSpanDays = useCallback((days: number) => {
    setSpanDaysState(days);
  }, []);

  const previousWindow = useCallback(() => {
    setEndDay((day) => shiftDayKey(day, -spanDays));
  }, [spanDays]);

  const nextWindow = useCallback(() => {
    setEndDay((day) => shiftDayKey(day, spanDays));
  }, [spanDays]);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  const [movingMealId, setMovingMealId] = useState<string | null>(null);

  const moveMeal = useCallback(
    async (meal: Meal, type: MealType) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setMovingMealId(meal.id);

      try {
        const updated = await updateMeal(token, meal.id, {
          type,
          foods: mealFoodInputs(meal),
        });

        setMeals((current) =>
          current.map((entry) => (entry.id === updated.id ? updated : entry)),
        );
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToLog"));
      } finally {
        setMovingMealId(null);
      }
    },
    [failureMessage, getToken],
  );

  return {
    loadState,
    meals,
    errorMessage,
    endDay,
    fromDay: range.from,
    spanDays,
    setSpanDays,
    previousWindow,
    nextWindow,
    refresh,
    moveMeal,
    movingMealId,
  };
}
