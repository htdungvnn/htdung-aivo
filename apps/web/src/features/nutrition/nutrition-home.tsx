"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { NutritionDiary } from "@aivo/types";
import { emptyDiaryNotice, mealTypeLabels } from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";

import { ApiError, deleteMeal, getDiary } from "./api";
import { CalorieHeadline, MacroRows } from "./components/nutrition-progress";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

/**
 * The nutrition home screen.
 *
 * It shows the progress of the day, the one action the day expects and the
 * diary of the day. Every number comes from the server; the screen never
 * calculates a target of its own and never decides which meal the user
 * should log.
 */
type LoadState = "loading" | "ready" | "error";

export function NutritionHome() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [diary, setDiary] = useState<NutritionDiary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    void getDiary()
      .then((result) => {
        if (!active) {
          return;
        }
        setDiary(result);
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
  const meals = diary?.meals ?? [];
  const consumed = diary?.consumed ?? null;
  const target = diary?.target ?? null;

  /**
   * The day with no meal in it.
   *
   * A day the user has not logged yet is not a day of zero calories: it is a
   * day the screen knows nothing about yet, so it says so.
   */
  const isEmpty = meals.length === 0;

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("nutrition.title")}
        </h1>

        <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-8">
          <CalorieHeadline
            consumed={
              consumed ?? {
                calories: 0,
                protein: 0,
                carbohydrates: 0,
                fat: 0,
                fiber: 0,
              }
            }
            isEmpty={isEmpty}
            target={target}
          />
          <div className="mt-7">
            <MacroRows
              consumed={
                consumed ?? {
                  calories: 0,
                  protein: 0,
                  carbohydrates: 0,
                  fat: 0,
                  fiber: 0,
                }
              }
              isEmpty={isEmpty}
              target={target}
            />
          </div>
        </section>

        {diary?.plan ? (
          <section
            className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
            data-testid="nutrition-plan-state"
          >
            <p className="text-sm font-semibold text-ink">
              {t("nutrition.mealPlanToday", {
                eaten: diary.plan.eaten,
                total: diary.plan.total,
              })}
            </p>
            <p className="mt-1 text-sm text-muted">
              {diary.plan.isComplete
                ? t("nutrition.mealPlanComplete")
                : t("nutrition.buildMealPlan")}
            </p>
          </section>
        ) : null}

        {/*
          The one action of the day.

          The button names the slot the day expects, so the user does not
          have to read the screen to work out what the app wants from them.
        */}
        <Link
          className="block rounded-[var(--radius-panel)] bg-accent px-7 py-5 text-center text-[1.0625rem] font-semibold text-accent-ink transition-colors hover:bg-accent-soft"
          data-testid="nutrition-scan-cta"
          href="/plan/nutrition/scan"
        >
          📷{" "}
          {diary?.expectedSlot
            ? t("nutrition.logSlot", {
                meal: mealLabels[diary.expectedSlot].toLowerCase(),
              })
            : t("nutrition.scanMyFood")}
        </Link>

        {/*
          The four actions of the nutrition feature.

          The pills of the header offered seven destinations and none of them
          told the user what they do. The row names the four things a user
          does with the nutrition of a day.
        */}
        <nav
          aria-label={t("nutrition.sections")}
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <ActionCard
            href="/plan/nutrition/scan"
            label={t("nav.scan")}
            testId="nutrition-action-scan"
          />
          <ActionCard
            href="/plan/nutrition/log"
            label={t("nutrition.library.title")}
            testId="nutrition-action-log"
          />
          <ActionCard
            href="/plan/nutrition/recommendations"
            label={t("nav.recommendations")}
            testId="nutrition-action-recommendations"
          />
          <ActionCard
            href="/plan/nutrition/history"
            label={t("nutrition.history.title")}
            testId="nutrition-action-history"
          />
        </nav>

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
 * One action of the nutrition feature.
 */
function ActionCard({
  href,
  label,
  testId,
}: {
  href: string;
  label: string;
  testId: string;
}) {
  return (
    <Link
      className="rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3 text-center text-sm font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand"
      data-testid={testId}
      href={href}
    >
      {label}
    </Link>
  );
}
