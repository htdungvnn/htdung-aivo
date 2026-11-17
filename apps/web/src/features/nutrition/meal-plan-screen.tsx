"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { MealPlan, MealType } from "@aivo/types";
import { mealTypeLabels } from "@aivo/nutrition-content";

import {
  ApiError,
  completePlannedMeal,
  createMealPlan,
  listMealPlans,
  replacePlannedMeal,
} from "./api";
import {
  MealPlanView,
  type ReplacementReason,
} from "./components/meal-plan-view";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";
import { usePaywall } from "@/src/features/billing/use-paywall";
import { FeaturePaywall } from "@/src/features/billing/feature-paywall";

/**
 * The meal plan screen.
 *
 * The plan is built by the server from the curated library and the constraints
 * of the user. The screen only collects the constraints and shows the result.
 */
export function MealPlanScreen() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [period, setPeriod] = useState<"DAY" | "WEEK">("WEEK");
  const [meals, setMeals] = useState<MealType[]>([
    "BREAKFAST",
    "LUNCH",
    "DINNER",
  ]);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [isBuilding, setIsBuilding] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // `read` is stable; the whole state object is not and would rebuild
  // `build` on every render.
  const {
    reason: paywallReason,
    read: readPaywall,
    dismiss: dismissPaywall,
  } = usePaywall();

  useEffect(() => {
    let active = true;

    void listMealPlans()
      .then((plans) => {
        if (active && plans.length > 0) {
          setPlan(plans[0]!);
        }
      })
      .catch(() => {
        // A failed lookup must not block the user from building a new plan.
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleMeal = useCallback((mealType: MealType) => {
    setMeals((current) =>
      current.includes(mealType)
        ? current.filter((entry) => entry !== mealType)
        : [...current, mealType],
    );
  }, []);

  const build = useCallback(async () => {
    setIsBuilding(true);
    setErrorMessage(null);
    dismissPaywall();

    try {
      const created = await createMealPlan({
        period,
        meals,
        ...(budgetAmount
          ? { budgetAmount: Number.parseInt(budgetAmount, 10) }
          : {}),
      });
      setPlan(created);
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
        router.replace("/login");
        return;
      }
      if (readPaywall(caught) !== null) {
        return;
      }

      setErrorMessage(failureMessage(caught, "nutrition.unableToBuild"));
    } finally {
      setIsBuilding(false);
    }
  }, [
    budgetAmount,
    meals,
    period,
    router,
    failureMessage,
    readPaywall,
    dismissPaywall,
  ]);

  const replace = useCallback(
    async (mealId: string, reason: ReplacementReason) => {
      if (!plan) {
        return;
      }

      setIsBusy(true);
      setErrorMessage(null);
      dismissPaywall();

      try {
        const updated = await replacePlannedMeal(plan.id, mealId, reason);
        setPlan(updated);
      } catch (caught) {
        // The swap is metered (MEAL_REPLACEMENT): a refusal is a paywall, as
        // on Mobile, not an error.
        if (readPaywall(caught) === null) {
          setErrorMessage(failureMessage(caught, "nutrition.unableToSwap"));
        }
      } finally {
        setIsBusy(false);
      }
    },
    [plan, failureMessage, readPaywall, dismissPaywall],
  );

  const complete = useCallback(
    async (mealId: string) => {
      if (!plan) {
        return;
      }

      setIsBusy(true);
      setErrorMessage(null);

      try {
        const updated = await completePlannedMeal(plan.id, mealId);
        setPlan(updated);
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToMark"));
      } finally {
        setIsBusy(false);
      }
    },
    [plan, failureMessage],
  );

  const mealLabels = mealTypeLabels(locale);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("nutrition.mealPlan")}
        </h1>

        <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-6">
          <fieldset>
            <legend className="text-sm font-semibold text-muted">
              {t("nutrition.howLong")}
            </legend>
            <div className="mt-3 flex gap-2">
              {(["DAY", "WEEK"] as const).map((option) => (
                <button
                  aria-pressed={period === option}
                  className={`min-h-12 rounded-[var(--radius-control)] border px-5 text-[0.9375rem] font-semibold transition-colors ${
                    period === option
                      ? "border-brand bg-mist text-brand"
                      : "border-line bg-surface text-muted hover:border-brand/40"
                  }`}
                  data-testid={`nutrition-plan-period-${option.toLowerCase()}`}
                  key={option}
                  onClick={() => setPeriod(option)}
                  type="button"
                >
                  {option === "DAY" ? t("nutrition.oneDay") : t("nutrition.oneWeek")}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className="text-sm font-semibold text-muted">
              {t("nutrition.whichMeals")}
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as MealType[]).map(
                (mealType) => (
                  <button
                    aria-pressed={meals.includes(mealType)}
                    className={`min-h-12 rounded-[var(--radius-control)] border px-5 text-[0.9375rem] font-semibold transition-colors ${
                      meals.includes(mealType)
                        ? "border-brand bg-mist text-brand"
                        : "border-line bg-surface text-muted hover:border-brand/40"
                    }`}
                    data-testid={`nutrition-plan-meal-slot-${mealType.toLowerCase()}`}
                    key={mealType}
                    onClick={() => toggleMeal(mealType)}
                    type="button"
                  >
                    {mealLabels[mealType]}
                  </button>
                ),
              )}
            </div>
          </fieldset>

          <label className="mt-6 block">
            <span className="text-sm font-semibold text-muted">
              {t("nutrition.budgetForPeriod")}
            </span>
            <input
              className="mt-2 min-h-12 w-full rounded-[var(--radius-control)] border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-brand"
              data-testid="nutrition-plan-budget"
              inputMode="numeric"
              onChange={(event) =>
                setBudgetAmount(event.target.value.replace(/\D/g, ""))
              }
              placeholder="700000"
              type="text"
              value={budgetAmount}
            />
          </label>

          <button
            className="mt-6 w-full rounded-full bg-brand-surface px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
            data-testid="nutrition-plan-build"
            disabled={isBuilding || meals.length === 0}
            onClick={() => void build()}
            type="button"
          >
            {isBuilding ? t("nutrition.buildingYourPlan") : t("nutrition.buildYourPlan")}
          </button>
        </section>

        <FeaturePaywall reason={paywallReason} testId="nutrition-plan-paywall" />

        {plan ? (
          <MealPlanView
            isBusy={isBusy}
            onComplete={(meal) => void complete(meal.id)}
            onReplace={(meal, reason) => void replace(meal.id, reason)}
            plan={plan}
          />
        ) : (
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("nutrition.buildPlanHint")}
          </p>
        )}

        {errorMessage ? (
          <p
            className="text-sm text-danger"
            data-testid="nutrition-plan-error"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}
