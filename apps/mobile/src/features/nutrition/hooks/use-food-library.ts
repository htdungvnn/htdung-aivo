import type { FoodOption, MealType, RecentFood } from "@aivo/types";
import {
  changePickedPortion,
  pickFood,
  recentFoodInput,
  type PickedFood,
} from "@aivo/nutrition-content";
import { useCallback, useEffect, useState } from "react";

import { useFailureMessage } from "@/features/settings/use-failure-message";

import { useAuth } from "../../auth/hooks/use-auth";
import {
  createMeal,
  getDiary,
  searchFoods,
  type MealFoodInput,
} from "../api";

export type { PickedFood };

/**
 * The state of the manual entry of a meal.
 */
export type FoodLibraryState = {
  /** The foods the server returned for the last search. */
  foods: FoodOption[];
  /** The foods the user picked for the meal. */
  picked: PickedFood[];
  /** The foods the user ate recently. */
  recentFoods: RecentFood[];
  /** True while a search is running. */
  isSearching: boolean;
  /** True while the meal is written to the diary. */
  isSaving: boolean;
  /** True when the last search failed. */
  hasFailed: boolean;
  errorMessage: string | null;
  search: (query: string) => Promise<void>;
  add: (food: FoodOption) => void;
  changePortion: (foodId: string, text: string) => void;
  remove: (foodId: string) => void;
  submit: (mealType: MealType) => Promise<boolean>;
  /** Log a food the user ate recently, in one tap. */
  logRecent: (food: RecentFood, mealType: MealType) => Promise<boolean>;
};

/**
 * The food library of the mobile app.
 *
 * The hook owns the search, the selection and the write to the diary. The
 * screen only renders what the hook provides.
 */
export function useFoodLibrary(): FoodLibraryState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [foods, setFoods] = useState<FoodOption[]>([]);
  const [picked, setPicked] = useState<PickedFood[]>([]);
  const [recentFoods, setRecentFoods] = useState<RecentFood[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * The foods the user ate recently.
   *
   * The screen opens on an empty search field, so the dish the user ate
   * yesterday is the shortcut they need. The list is a convenience: a
   * failure to read it never blocks the screen.
   */
  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const diary = await getDiary(token);

        if (active) {
          setRecentFoods(diary.recentFoods);
        }
      } catch {
        // The shortcut is optional: a failure never blocks the manual entry.
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken]);

  const search = useCallback(
    async (query: string) => {
      const term = query.trim();

      if (term.length === 0) {
        setFoods([]);
        setHasFailed(false);
        return;
      }

      const token = await getToken();
      if (!token) {
        return;
      }

      setIsSearching(true);
      setErrorMessage(null);

      try {
        const results = await searchFoods(token, term);

        setFoods(results);
        setHasFailed(false);
      } catch (caught) {
        setHasFailed(true);
        setErrorMessage(failureMessage(caught, "nutrition.library.failed"));
      } finally {
        setIsSearching(false);
      }
    },
    [getToken, failureMessage],
  );

  const add = useCallback((food: FoodOption) => {
    setPicked((current) => pickFood(current, food));
  }, []);

  const changePortion = useCallback((foodId: string, text: string) => {
    setPicked((current) => changePickedPortion(current, foodId, text));
  }, []);

  const remove = useCallback((foodId: string) => {
    setPicked((current) => current.filter((entry) => entry.food.id !== foodId));
  }, []);

  const submit = useCallback(
    async (mealType: MealType): Promise<boolean> => {
      const token = await getToken();
      if (!token || picked.length === 0) {
        return false;
      }

      setIsSaving(true);
      setErrorMessage(null);

      try {
        const foods: MealFoodInput[] = picked.map((entry) => ({
          foodId: entry.food.id,
          name: entry.food.name,
          amount: { value: entry.grams, unit: "GRAM" },
          grams: entry.grams,
        }));

        await createMeal(token, { type: mealType, foods });

        return true;
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.log.failed"));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [picked, getToken, failureMessage],
  );

  /**
   * Log a food the user ate recently, in one tap.
   *
   * The meal is written with the slot the user picked, because the recent
   * food carries the slot it was eaten in, not the slot of today.
   */
  const logRecent = useCallback(
    async (food: RecentFood, mealType: MealType): Promise<boolean> => {
      const token = await getToken();
      if (!token) {
        return false;
      }

      setIsSaving(true);
      setErrorMessage(null);

      try {
        await createMeal(token, {
          type: mealType,
          foods: [recentFoodInput(food)],
        });

        return true;
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.log.failed"));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [getToken, failureMessage],
  );

  return {
    foods,
    picked,
    recentFoods,
    isSearching,
    isSaving,
    hasFailed,
    errorMessage,
    search,
    add,
    changePortion,
    remove,
    submit,
    logRecent,
  };
}
