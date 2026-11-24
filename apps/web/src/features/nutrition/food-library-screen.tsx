"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { FoodOption, MealType, RecentFood } from "@aivo/types";
import {
  changePickedPortion,
  foodDisplayName,
  mealTypeLabels,
  pickFood,
  pickedNutrition,
  recentFoodInput,
  type PickedFood,
} from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";

import { ApiError, createMeal, getDiary, searchFoods } from "./api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, ErrorState, Panel } from "@aivo/ui";

/**
 * The manual entry of a meal.
 *
 * The food library is the fallback of the camera: when the photo is unclear or
 * the AI picked the wrong dish, the user searches the curated library and
 * writes the meal by hand.
 *
 * The screen never calculates a nutrition value. It shows the nutrition the
 * server sent for every food and sends the grams back; the diary takes the
 * nutrition of the meal from the library of the server.
 */

/** The meal slots of a day. */
const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/** The states of the load of the library. */
type LoadState = "loading" | "ready" | "error";

export function FoodLibraryScreen() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [query, setQuery] = useState("");
  const [foods, setFoods] = useState<FoodOption[]>([]);
  const [picked, setPicked] = useState<PickedFood[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recentFoods, setRecentFoods] = useState<RecentFood[]>([]);

  const search = useCallback(
    async (term: string) => {
      if (term.trim().length === 0) {
        setFoods([]);
        setLoadState("ready");
        return;
      }

      setIsSearching(true);
      setErrorMessage(null);

      try {
        const results = await searchFoods(term.trim());
        setFoods(results);
        setLoadState("ready");
      } catch (caught) {
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          router.replace("/login");
          return;
        }
        setErrorMessage(failureMessage(caught, "nutrition.library.failed"));
        setLoadState("error");
      } finally {
        setIsSearching(false);
      }
    },
    [failureMessage, router],
  );

  // The library is empty until the user types, so the screen opens on the
  // invitation to search rather than on a long list.
  useEffect(() => {
    setLoadState("ready");
  }, []);

  /**
   * The foods the user ate recently.
   *
   * The screen opens on an empty search field, so the dish the user ate
   * yesterday is the shortcut they need. The list is a convenience: a
   * failure to read it never blocks the screen.
   */
  useEffect(() => {
    let active = true;

    void getDiary()
      .then((diary) => {
        if (active) {
          setRecentFoods(diary.recentFoods);
        }
      })
      .catch(() => {
        // The shortcut is optional: a failure never blocks the manual entry.
      });

    return () => {
      active = false;
    };
  }, []);

  /**
   * Log a food the user ate recently, in one tap.
   *
   * The meal is written with the slot the user picked, because the recent
   * food carries the slot it was eaten in, not the slot of today.
   */
  const logRecent = useCallback(
    async (food: RecentFood) => {
      setIsSaving(true);
      setErrorMessage(null);

      try {
        await createMeal({
          type: mealType,
          foods: [recentFoodInput(food)],
        });

        router.push("/plan/nutrition");
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.log.failed"));
      } finally {
        setIsSaving(false);
      }
    },
    [mealType, router, failureMessage],
  );

  const add = useCallback(
    (food: FoodOption) => {
      setPicked((current) => pickFood(current, food));
      setNotice(t("nutrition.library.added", { name: foodDisplayName(food, locale) }));
    },
    [locale, t],
  );

  const changePortion = useCallback((foodId: string, text: string) => {
    setPicked((current) => changePickedPortion(current, foodId, text));
  }, []);

  /** The field never stays empty: an empty text restores the last portion. */
  const restorePortion = useCallback((foodId: string) => {
    setPicked((current) =>
      current.map((entry) =>
        entry.food.id === foodId && entry.text.length === 0
          ? { ...entry, text: String(entry.grams) }
          : entry,
      ),
    );
  }, []);

  const remove = useCallback((foodId: string) => {
    setPicked((current) => current.filter((entry) => entry.food.id !== foodId));
  }, []);

  const submit = useCallback(async () => {
    if (picked.length === 0) {
      setErrorMessage(t("nutrition.log.empty"));
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await createMeal({
        type: mealType,
        foods: picked.map((entry) => ({
          foodId: entry.food.id,
          name: entry.food.name,
          amount: { value: entry.grams, unit: "GRAM" },
          grams: entry.grams,
        })),
      });

      router.push("/plan/nutrition");
    } catch (caught) {
      setErrorMessage(failureMessage(caught, "nutrition.log.failed"));
    } finally {
      setIsSaving(false);
    }
  }, [picked, mealType, router, failureMessage, t]);

  const mealLabels = mealTypeLabels(locale);

  // The preview uses the same functions the server uses to build the meal, so
  // the two never disagree. The diary itself always takes the number the
  // server sent.
  const preview = pickedNutrition(picked);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("nutrition.library.title")}
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("nutrition.library.description")}
          </p>
        </header>

        <Panel>
          <fieldset>
            <legend className="text-sm font-semibold text-muted">
              {t("nutrition.log.mealType")}
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {MEAL_SLOTS.map((slot) => (
                <button
                  aria-pressed={mealType === slot}
                  className={`min-h-12 rounded-[var(--radius-control)] border px-5 text-[0.9375rem] font-semibold transition-colors ${
                    mealType === slot
                      ? "border-brand bg-mist text-brand"
                      : "border-line bg-surface text-muted hover:border-brand/40"
                  }`}
                  data-testid={`nutrition-library-slot-${slot.toLowerCase()}`}
                  key={slot}
                  onClick={() => setMealType(slot)}
                  type="button"
                >
                  {mealLabels[slot]}
                </button>
              ))}
            </div>
          </fieldset>

          <form
            className="mt-6 flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void search(query);
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="text-sm font-semibold text-muted">
                {t("nutrition.library.search")}
              </span>
              <input
                className="mt-2 min-h-12 w-full rounded-[var(--radius-control)] border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-brand"
                data-testid="nutrition-library-search"
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("nutrition.library.searchPlaceholder")}
                type="search"
                value={query}
              />
            </label>

            <Button
              data-testid="nutrition-library-search-button"
              disabled={isSearching}
              type="submit"
              variant="secondary"
            >
              {isSearching
                ? t("nutrition.library.searching")
                : t("nutrition.library.search")}
            </Button>
          </form>
        </Panel>

        {loadState === "error" ? (
          <ErrorState
            headingLevel={2}
            onRetry={() => void search(query)}
            retryLabel={t("common.tryAgain")}
            title={t("nutrition.library.failed")}
          />
        ) : null}

        {/*
          The foods the user ate recently.

          The library is empty until the user types, so the dish the user ate
          yesterday is the shortcut they need. The section sits above the
          search results, because it is the faster path.
        */}
        {recentFoods.length > 0 ? (
          <section data-testid="nutrition-recent-foods">
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("nutrition.recentFoods")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {t("nutrition.recentFoodsHint")}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {recentFoods.map((food) => (
                <li key={`${food.name}-${food.consumedAt}`}>
                  <button
                    className="min-h-12 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-60"
                    data-testid={`nutrition-recent-food-${food.name}`}
                    disabled={isSaving}
                    onClick={() => void logRecent(food)}
                    type="button"
                  >
                    {t("nutrition.addRecentFood", { name: food.name })}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {loadState === "ready" && foods.length > 0 ? (
          <ul className="flex flex-col gap-3" data-testid="nutrition-library-results">
            {foods.map((food) => (
              <li
                className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5"
                data-testid={`nutrition-library-food-${food.id}`}
                key={food.id}
              >
                <div className="min-w-0">
                  <p className="text-[1.0625rem] font-semibold text-ink">
                    {foodDisplayName(food, locale)}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {t("nutrition.library.per100g", {
                      calories: formatNumber(
                        locale,
                        food.nutritionPer100g.calories,
                      ),
                    })}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    {t("nutrition.library.typicalServing", {
                      grams: formatNumber(locale, food.typicalServingGrams),
                    })}
                  </p>
                </div>

                <Button
                  data-testid={`nutrition-library-add-${food.id}`}
                  onClick={() => add(food)}
                  size="sm"
                  variant="secondary"
                >
                  {t("nutrition.library.add")}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}

        {loadState === "ready" && !isSearching && query.trim().length > 0 && foods.length === 0 ? (
          <p
            className="text-[1.0625rem] leading-relaxed text-muted"
            data-testid="nutrition-library-empty"
          >
            {t("nutrition.library.empty")}
          </p>
        ) : null}

        {picked.length > 0 ? (
          <Panel
            data-testid="nutrition-library-picked"
            title={t("nutrition.log.selected")}
          >
            <ul className="flex flex-col gap-4">
              {picked.map((entry) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-4"
                  data-testid={`nutrition-library-picked-${entry.food.id}`}
                  key={entry.food.id}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {foodDisplayName(entry.food, locale)}
                    </p>
                    <label className="mt-2 flex items-center gap-3">
                      <span className="text-sm text-muted">
                        {t("nutrition.log.portion")}
                      </span>
                      <input
                        aria-label={t("a11y.portionOf", {
                          name: entry.food.name,
                        })}
                        className="min-h-12 w-28 rounded-[var(--radius-control)] border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-brand"
                        data-testid={`nutrition-library-grams-${entry.food.id}`}
                        inputMode="numeric"
                        onBlur={() => restorePortion(entry.food.id)}
                        onChange={(event) => {
                          changePortion(entry.food.id, event.target.value);
                        }}
                        onFocus={(event) => {
                          event.currentTarget.select();
                        }}
                        type="text"
                        value={entry.text}
                      />
                    </label>
                  </div>

                  <Button
                    data-testid={`nutrition-library-remove-${entry.food.id}`}
                    onClick={() => remove(entry.food.id)}
                    size="sm"
                    variant="ghost"
                  >
                    {t("common.remove")}
                  </Button>
                </li>
              ))}
            </ul>

            <p className="mt-5 text-sm text-muted" data-testid="nutrition-library-total">
              {t("nutrition.kcalAndProtein", {
                calories: formatNumber(locale, preview.calories),
                protein: formatNumber(locale, preview.protein),
              })}
            </p>
          </Panel>
        ) : null}

        {notice ? (
          <p className="text-sm text-brand" data-testid="nutrition-library-notice">
            {notice}
          </p>
        ) : null}

        {errorMessage ? (
          <p className="text-sm text-danger" data-testid="nutrition-library-error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <Button
          data-testid="nutrition-library-submit"
          disabled={isSaving || picked.length === 0}
          onClick={() => void submit()}
        >
          {isSaving ? t("nutrition.log.submitting") : t("nutrition.log.submit")}
        </Button>
      </div>
    </div>
  );
}
