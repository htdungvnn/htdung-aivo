"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { DailyNutrition, Meal } from "@aivo/types";
import { EMPTY_DIARY_NOTICE, MEAL_TYPE_LABELS } from "@aivo/nutrition-content";

import { ApiError, createMeal, deleteMeal, getHistory, getToday } from "./api";
import { CalorieHeadline, MacroRows } from "./components/nutrition-progress";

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
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't load your nutrition.",
        );
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => load(), [load]);

  const remove = useCallback(
    async (mealId: string) => {
      try {
        await deleteMeal(mealId);
        load();
      } catch (caught) {
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't remove that meal.",
        );
      }
    },
    [load],
  );

  if (loadState === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">Loading your nutrition...</p>
      </main>
    );
  }

  if (loadState === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-ink">
            We couldn&rsquo;t load your nutrition
          </h1>
          <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
            {errorMessage}
          </p>
          <button
            className="mt-8 rounded-full bg-forest px-7 py-4 text-base font-semibold text-white"
            onClick={() => window.location.reload()}
            type="button"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <nav aria-label="Nutrition sections" className="flex flex-wrap gap-2">
          <Link
            className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white"
            href="/nutrition"
          >
            Today
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-forest"
            href="/nutrition/scan"
          >
            Scan
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-forest"
            href="/nutrition/recommendations"
          >
            Recommendations
          </Link>
          <Link
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-forest"
            href="/nutrition/meal-plan"
          >
            Meal Plan
          </Link>
        </nav>

        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          Nutrition
        </h1>

        <section className="rounded-[1.75rem] border border-line bg-surface p-8">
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
          className="block rounded-[1.75rem] bg-lime px-7 py-5 text-center text-[1.0625rem] font-semibold text-forest transition-colors hover:bg-lime-soft"
          data-testid="nutrition-scan-cta"
          href="/nutrition/scan"
        >
          📷 Scan my food
        </Link>

        <section>
          <h2 className="text-sm font-semibold tracking-wide text-forest/70">
            TODAY&rsquo;S MEALS
          </h2>

          {meals.length === 0 ? (
            <p
              className="mt-4 text-[1.0625rem] leading-relaxed text-muted"
              data-testid="nutrition-empty"
            >
              {EMPTY_DIARY_NOTICE}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {meals.map((meal) => (
                <li
                  className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-surface p-5"
                  data-testid="nutrition-meal-row"
                  key={meal.id}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wide text-forest/70">
                      {MEAL_TYPE_LABELS[meal.type]}
                    </p>
                    <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
                      {meal.foods.map((food) => food.name).join(", ") ||
                        "Logged meal"}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {meal.nutrition.calories.toLocaleString("en-US")} kcal ·{" "}
                      {meal.nutrition.protein}g protein
                    </p>
                  </div>
                  <button
                    aria-label={`Remove the ${MEAL_TYPE_LABELS[meal.type]} meal`}
                    className="shrink-0 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:border-danger/40 hover:text-danger"
                    onClick={() => void remove(meal.id)}
                    type="button"
                  >
                    Remove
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
    </main>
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
