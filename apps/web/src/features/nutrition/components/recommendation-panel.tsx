"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type {
  MealRecommendation,
  MealType,
  RecommendationResponse,
} from "@aivo/types";
import { MEAL_BY_ID, mealTypeLabels } from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";
import { EmptyState } from "@aivo/ui";

import { ApiError, createMeal, getRecommendations, getToday } from "../api";
import { MEAL_SLOTS } from "./scan-flow";
import { RecommendationCard } from "./recommendation-card";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";
import { FeaturePaywall } from "@/src/features/billing/feature-paywall";
import { usePaywall } from "@/src/features/billing/use-paywall";

/**
 * The panel of the AI menu.
 *
 * The panel is the answer of the Meals destination: the user gives a budget
 * and a preparation time, and the server answers the dishes that match those
 * constraints and the goals of the user.
 *
 * The panel never ranks a dish and never calculates a calorie: every number
 * comes from the server.
 *
 * The panel is shared by the Meals destination and the recommendation route,
 * so the two screens never say one thing about the same dish.
 */
export function RecommendationPanel() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [maxTimeMinutes, setMaxTimeMinutes] = useState("");
  const [response, setResponse] = useState<RecommendationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLogging, setIsLogging] = useState<string | null>(null);
  // `null` while the target of the user is being checked. Without a target
  // the server answers 409, so the panel never asks for a menu.
  const [hasTarget, setHasTarget] = useState<boolean | null>(null);
  // `read` is stable, so it can sit in a dependency array; the whole state
  // object changes on every render and would loop the effect.
  const {
    reason: paywallReason,
    read: readPaywall,
    dismiss: dismissPaywall,
  } = usePaywall();

  useEffect(() => {
    let active = true;

    getToday()
      .then((today) => {
        if (active) {
          setHasTarget(today.target !== null);
        }
      })
      .catch(() => {
        // The check is a courtesy: when it fails the menu request decides.
        if (active) {
          setHasTarget(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (hasTarget !== true) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    dismissPaywall();

    try {
      const result = await getRecommendations({
        mealType,
        ...(budgetAmount
          ? { budgetAmount: Number.parseInt(budgetAmount, 10) }
          : {}),
        ...(maxTimeMinutes
          ? { maxTimeMinutes: Number.parseInt(maxTimeMinutes, 10) }
          : {}),
      });
      setResponse(result);
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
        router.replace("/login");
        return;
      }
      if (caught instanceof ApiError && caught.code === "NUTRITION_NO_TARGET") {
        setHasTarget(false);
        return;
      }
      if (readPaywall(caught) !== null) {
        return;
      }
      setErrorMessage(failureMessage(caught, "nutrition.noMatch"));
    } finally {
      setIsLoading(false);
    }
  }, [
    hasTarget,
    budgetAmount,
    maxTimeMinutes,
    mealType,
    router,
    failureMessage,
    readPaywall,
    dismissPaywall,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  const log = useCallback(
    async (recommendation: MealRecommendation) => {
      setIsLogging(recommendation.id);
      setErrorMessage(null);

      try {
        // The recommendation is a curated meal, so its ingredients are known
        // and the diary can be written from the same shared library.
        const curated = MEAL_BY_ID.get(recommendation.id);
        if (!curated) {
          throw new Error(t("nutrition.unavailableSuggestion"));
        }

        await createMeal({
          type: mealType,
          foods: curated.ingredients.map((ingredient) => ({
            foodId: ingredient.food.id,
            name: ingredient.food.name,
            amount: { value: ingredient.grams, unit: "GRAM" },
            grams: ingredient.grams,
          })),
        });
        router.push("/plan/nutrition");
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToLog"));
      } finally {
        setIsLogging(null);
      }
    },
    [mealType, router, failureMessage, t],
  );

  const mealLabels = mealTypeLabels(locale);

  if (hasTarget === false) {
    return (
      <section
        className="rounded-[var(--radius-panel)] border border-line bg-surface"
        data-testid="nutrition-no-target"
      >
        <EmptyState
          action={
            <Link
              className="inline-flex min-h-11 items-center rounded-full bg-brand-surface px-6 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-brand"
              href="/profile/body"
            >
              {t("navigation.mealsNoTarget.action")}
            </Link>
          }
          description={t("navigation.mealsNoTarget.body")}
          title={t("navigation.mealsNoTarget.title")}
        />
      </section>
    );
  }

  return (
    <>
      <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-6">
        <fieldset>
          <legend className="text-sm font-semibold text-muted">
            {t("nutrition.meal")}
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
                data-testid={`nutrition-recommendation-slot-${slot.toLowerCase()}`}
                key={slot}
                onClick={() => setMealType(slot)}
                type="button"
              >
                {mealLabels[slot]}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-muted">
              {t("nutrition.budget")}
            </span>
            <input
              className="mt-2 min-h-12 w-full rounded-[var(--radius-control)] border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-brand"
              data-testid="nutrition-recommendation-budget"
              inputMode="numeric"
              onChange={(event) =>
                setBudgetAmount(event.target.value.replace(/\D/g, ""))
              }
              placeholder="30000"
              type="text"
              value={budgetAmount}
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-muted">
              {t("nutrition.maxPrepTime")}
            </span>
            <input
              className="mt-2 min-h-12 w-full rounded-[var(--radius-control)] border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-brand"
              data-testid="nutrition-recommendation-time"
              inputMode="numeric"
              onChange={(event) =>
                setMaxTimeMinutes(event.target.value.replace(/\D/g, ""))
              }
              placeholder="20"
              type="text"
              value={maxTimeMinutes}
            />
          </label>
        </div>
      </section>

      {response ? (
        <section className="rounded-[var(--radius-panel)] border border-line bg-mist p-6">
          <p className="text-sm font-semibold text-brand/70">
            {t("nutrition.leftForToday")}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-brand">
            {formatNumber(locale, response.remaining.calories)} kcal
          </p>
          <p className="mt-1 text-[0.9375rem] text-brand/70">
            {t("nutrition.proteinLeft", {
              protein: formatNumber(locale, response.remaining.protein),
            })}
          </p>
        </section>
      ) : null}

      <FeaturePaywall reason={paywallReason} testId="recommendations-paywall" />

      {isLoading || hasTarget === null ? (
        <p className="text-sm text-muted">{t("nutrition.findingMatch")}</p>
      ) : paywallReason ? null : response && response.infeasible ? (
        <p
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-6 text-[1.0625rem] leading-relaxed text-muted"
          data-testid="nutrition-recommendation-empty"
        >
          {noticeMessage(t, response.notice)}
        </p>
      ) : (
        <ul
          className="flex flex-col gap-4"
          data-testid="nutrition-recommendation-list"
        >
          {response?.recommendations.map((recommendation) => (
            <RecommendationCard
              key={recommendation.id}
              onChoose={(entry) => void log(entry)}
              recommendation={recommendation}
            />
          ))}
        </ul>
      )}

      {errorMessage ? (
        <p className="text-sm text-danger" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </>
  );
}

/**
 * The localized explanation of an infeasible recommendation.
 *
 * The API answers with a stable code, never with a sentence. An unknown code
 * falls back to the generic message, so the code itself never reaches the
 * screen.
 */
export function noticeMessage(
  t: (
    key:
      | "nutrition.noMatchWithBudget"
      | "nutrition.noMatchWithTime"
      | "nutrition.noMatch",
  ) => string,
  notice: RecommendationResponse["notice"],
): string {
  switch (notice) {
    case "NO_MATCH_WITH_BUDGET":
      return t("nutrition.noMatchWithBudget");
    case "NO_MATCH_WITH_TIME":
      return t("nutrition.noMatchWithTime");
    default:
      return t("nutrition.noMatch");
  }
}
