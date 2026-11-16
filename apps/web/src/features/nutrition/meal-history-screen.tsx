"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import type { Meal, MealType } from "@aivo/types";
import {
  dayRangeOf,
  historyDays,
  mealDisplayName,
  mealFoodInputs,
  mealTypeLabels,
  shiftDayKey,
  utcDayKey,
} from "@aivo/nutrition-content";
import { formatNumber, longDateLabel } from "@aivo/i18n";

import { ApiError, getHistory, updateMeal } from "./api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, ErrorState, Panel } from "@aivo/ui";

/**
 * The browser of the meal history.
 *
 * The diary of the day lives on the nutrition home. This screen answers the
 * other question: what did I eat last week?
 *
 * Every number comes from the server. The screen only groups the meals it
 * received by day and moves the window the user asked for.
 */

/** The windows the user can browse. */
const SPANS = [
  { id: "7", days: 7 },
  { id: "30", days: 30 },
] as const;

/** The slots a meal can be moved to. */
const SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

type LoadState = "loading" | "ready" | "error";

export function MealHistoryScreen() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [spanDays, setSpanDays] = useState<number>(7);
  const [endDay, setEndDay] = useState<string>(() => utcDayKey(new Date()));
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [movingMealId, setMovingMealId] = useState<string | null>(null);

  // The router is kept in a ref: the window must only reload when the range
  // changes, never because the router object was rebuilt.
  const routerRef = useRef(router);
  routerRef.current = router;

  const range = dayRangeOf(spanDays, endDay);
  const from = range.from;
  const to = range.to;

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");
    setErrorMessage(null);

    void getHistory(from, to)
      .then((result) => {
        if (!active) {
          return;
        }
        setMeals(result.meals);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          routerRef.current.replace("/login");
          return;
        }
        setErrorMessage(failureMessage(caught, "nutrition.history.failed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [from, to, failureMessage]);

  useEffect(() => load(), [load]);

  /**
   * Move a meal to another slot of the day.
   *
   * The foods of the meal are sent again, so the diary of the day always
   * matches the meal the user sees.
   */
  const move = useCallback(
    async (meal: Meal, type: MealType) => {
      setMovingMealId(meal.id);
      setErrorMessage(null);

      try {
        const updated = await updateMeal(meal.id, {
          type,
          foods: mealFoodInputs(meal),
        });

        setMeals((current) =>
          current.map((entry) => (entry.id === updated.id ? updated : entry)),
        );
      } catch (caught) {
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          routerRef.current.replace("/login");
          return;
        }
        setErrorMessage(failureMessage(caught, "nutrition.unableToLog"));
      } finally {
        setMovingMealId(null);
      }
    },
    [failureMessage],
  );

  const days = historyDays(meals);
  const mealLabels = mealTypeLabels(locale);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("nutrition.history.title")}
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("nutrition.history.description")}
          </p>
        </header>

        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {SPANS.map((span) => (
                <button
                  aria-pressed={spanDays === span.days}
                  className={`min-h-12 rounded-[var(--radius-control)] border px-5 text-[0.9375rem] font-semibold transition-colors ${
                    spanDays === span.days
                      ? "border-brand bg-mist text-brand"
                      : "border-line bg-surface text-muted hover:border-brand/40"
                  }`}
                  data-testid={`nutrition-history-span-${span.id}`}
                  key={span.id}
                  onClick={() => setSpanDays(span.days)}
                  type="button"
                >
                  {span.days === 7
                    ? t("nutrition.history.lastSevenDays")
                    : t("nutrition.history.lastThirtyDays")}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                data-testid="nutrition-history-previous"
                onClick={() => setEndDay((day) => shiftDayKey(day, -spanDays))}
                size="sm"
                variant="secondary"
              >
                {t("nutrition.history.previous")}
              </Button>

              <Button
                data-testid="nutrition-history-next"
                onClick={() => setEndDay((day) => shiftDayKey(day, spanDays))}
                size="sm"
                variant="secondary"
              >
                {t("nutrition.history.next")}
              </Button>
            </div>
          </div>

          <p className="mt-4 text-sm text-muted" data-testid="nutrition-history-range">
            {t("nutrition.history.range", {
              from: longDateLabel(locale, range.from),
              to: longDateLabel(locale, range.to),
            })}
          </p>
        </Panel>

        {loadState === "loading" ? (
          <p className="text-sm text-muted">{t("common.loading")}</p>
        ) : null}

        {loadState === "error" ? (
          <ErrorState
            headingLevel={2}
            onRetry={() => load()}
            retryLabel={t("common.tryAgain")}
            title={t("nutrition.history.failed")}
            description={
              errorMessage && errorMessage !== t("nutrition.history.failed")
                ? errorMessage
                : undefined
            }
          />
        ) : null}

        {loadState === "ready" && days.length === 0 ? (
          <p
            className="text-[1.0625rem] leading-relaxed text-muted"
            data-testid="nutrition-history-empty"
          >
            {t("nutrition.history.empty")}
          </p>
        ) : null}

        {loadState === "ready" && days.length > 0 ? (
          <div className="flex flex-col gap-6" data-testid="nutrition-history-days">
            {days.map((day) => (
              <section
                className="rounded-[var(--radius-panel)] border border-line bg-surface p-6"
                data-testid={`nutrition-history-day-${day.date}`}
                key={day.date}
              >
                <header className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="text-lg font-bold text-ink">
                    {longDateLabel(locale, day.date)}
                  </h2>

                  <p className="text-sm text-muted tabular-nums">
                    {t("nutrition.history.total", {
                      calories: formatNumber(locale, day.totals.calories),
                      protein: formatNumber(locale, day.totals.protein),
                    })}
                  </p>
                </header>

                <ul className="mt-4 flex flex-col gap-3">
                  {day.meals.map((meal) => (
                    <li
                      className="rounded-[var(--radius-card)] border border-line bg-canvas p-4"
                      data-testid={`nutrition-history-meal-${meal.id}`}
                      key={meal.id}
                    >
                      <p className="text-xs font-semibold tracking-wide text-brand/70">
                        {mealLabels[meal.type]}
                      </p>
                      <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
                        {mealDisplayName(meal, locale) || t("nutrition.loggedMeal")}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {t("nutrition.kcalAndProtein", {
                          calories: formatNumber(locale, meal.nutrition.calories),
                          protein: formatNumber(locale, meal.nutrition.protein),
                        })}
                      </p>

                      {/*
                        A meal often lands in the wrong slot. The user moves
                        it, and the diary of the day follows.
                      */}
                      <div
                        className="mt-3 flex flex-wrap gap-2"
                        data-testid={`nutrition-history-move-${meal.id}`}
                      >
                        {SLOTS.map((slot) => (
                          <button
                            aria-pressed={meal.type === slot}
                            className={`min-h-11 rounded-full border px-4 text-xs font-semibold transition-colors ${
                              meal.type === slot
                                ? "border-brand bg-mist text-brand"
                                : "border-line bg-surface text-muted hover:border-brand/40"
                            }`}
                            data-testid={`nutrition-history-move-${meal.id}-${slot.toLowerCase()}`}
                            disabled={movingMealId === meal.id}
                            key={slot}
                            onClick={() => void move(meal, slot)}
                            type="button"
                          >
                            {mealLabels[slot]}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
