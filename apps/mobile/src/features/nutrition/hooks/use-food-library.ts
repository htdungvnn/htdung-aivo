import type { FoodOption, MealType } from "@aivo/types";
import {
  changePickedPortion,
  pickFood,
  type PickedFood,
} from "@aivo/nutrition-content";
import { useCallback, useState } from "react";

import { useFailureMessage } from "@/features/settings/use-failure-message";

import { useAuth } from "../../auth/hooks/use-auth";
import { createMeal, searchFoods, type MealFoodInput } from "../api";

export type { PickedFood };

/**
 * The state of the manual entry of a meal.
 */
export type FoodLibraryState = {
  /** The foods the server returned for the last search. */
  foods: FoodOption[];
  /** The foods the user picked for the meal. */
  picked: PickedFood[];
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
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  return {
    foods,
    picked,
    isSearching,
    isSaving,
    hasFailed,
    errorMessage,
    search,
    add,
    changePortion,
    remove,
    submit,
  };
}
