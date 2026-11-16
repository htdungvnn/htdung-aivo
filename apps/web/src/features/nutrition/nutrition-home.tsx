"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { DailyNutrition, Meal } from "@aivo/types";
import { emptyDiaryNotice, mealTypeLabels } from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";

import { ApiError, createMeal, deleteMeal, getHistory, getToday } from "./api";
import { CalorieHeadline, MacroRows } from "./components/nutrition-progress";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

/**
 * The nutrition home screen.
 *
 * It shows the progress of the day, the quick action of scanning a meal and
 * the diary of the day. Every number comes from the server; the screen never
 * calculates a target of its own.
 */
type LoadState = "loading" | "ready" | "error";

export function NutritionHome() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [today, setToday] = useState<DailyNutrition | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    void Promise.all([getToday(), getMealsOfToday()])
      .then(([daily, dailyMeals]) => {
        if (!active) {
          return;
        }
        setToday(daily);
        setMeals(dailyMeals);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          router.replace("/login");
          return;
        }
        setErrorMessage(failureMessage(caught, "nutrition.unableToLoad"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [router, failureMessage]);

  useEffect(() => load(), [load]);

  const remove = useCallback(
    async (mealId: string) => {
      try {
        await deleteMeal(mealId);
        load();
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToRemove"));
      }
    },
    [load, failureMessage],
  );

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("nutrition.loading")}</p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={t("nutrition.loadFailed")}
            description={
              errorMessage && errorMessage !== t("nutrition.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => window.location.reload()}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  const mealLabels = mealTypeLabels(locale);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <nav aria-label={t("nutrition.sections")} className="flex flex-wrap gap-2">
          <Link
            className="rounded-full bg-brand-surface px-4 py-2 text-sm font-semibold text-white"
            href="/plan/nutrition"
          >
            {t("common.today")}
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-brand"
            href="/plan/nutrition/scan"
          >
            {t("nav.scan")}
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-brand"
            href="/plan/nutrition/recommendations"
          >
            {t("nav.recommendations")}
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-brand"
            href="/plan/nutrition/log"
          >
            {t("nutrition.library.title")}
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-brand"
            href="/plan/nutrition/history"
          >
            {t("nutrition.history.title")}
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-brand"
            href="/meals"
          >
            {t("nav.mealPlan")}
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-brand"
            href="/coach"
          >
            {t("nav.coach")}
          </Link>
        </nav>

        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("nutrition.title")}
        </h1>

        <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-8">
          <CalorieHeadline
            consumed={
              today?.consumed ?? {
                calories: 0,
                protein: 0,
                carbohydrates: 0,
                fat: 0,
                fiber: 0,
              }
            }
            target={today?.target ?? null}
          />
          <div className="mt-7">
            <MacroRows
              consumed={
                today?.consumed ?? {
                  calories: 0,
                  protein: 0,
                  carbohydrates: 0,
                  fat: 0,
                  fiber: 0,
                }
              }
              target={today?.target ?? null}
            />
          </div>
        </section>

        <Link
          className="block rounded-[var(--radius-panel)] bg-accent px-7 py-5 text-center text-[1.0625rem] font-semibold text-accent-ink transition-colors hover:bg-accent-soft"
          data-testid="nutrition-scan-cta"
          href="/plan/nutrition/scan"
        >
          📷 {t("nutrition.scanMyFood")}
        </Link>

        <section>
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("nutrition.todaysMeals")}
          </h2>

          {meals.length === 0 ? (
            <p
              className="mt-4 text-[1.0625rem] leading-relaxed text-muted"
              data-testid="nutrition-empty"
            >
              {emptyDiaryNotice(locale)}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {meals.map((meal) => (
                <li
                  className="flex items-start justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5"
                  data-testid="nutrition-meal-row"
                  key={meal.id}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wide text-brand/70">
                      {mealLabels[meal.type]}
                    </p>
                    <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
                      {meal.foods.map((food) => food.name).join(", ") ||
                        t("nutrition.loggedMeal")}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {t("nutrition.kcalAndProtein", {
                        calories: formatNumber(locale, meal.nutrition.calories),
                        protein: formatNumber(locale, meal.nutrition.protein),
                      })}
                    </p>
                  </div>
                  <button
                    aria-label={t("nutrition.removeMeal", {
                      meal: mealLabels[meal.type],
                    })}
                    className="shrink-0 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:border-danger/40 hover:text-danger"
                    onClick={() => void remove(meal.id)}
                    type="button"
                  >
                    {t("common.remove")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {errorMessage ? (
          <p className="text-sm text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * The meals of the current day.
 */
async function getMealsOfToday(): Promise<Meal[]> {
  const date = new Date().toISOString().slice(0, 10);
  const { meals } = await getHistory(date, date);
  return meals;
}

export { createMeal };
