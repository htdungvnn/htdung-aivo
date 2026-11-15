"use client";

import type { MealPlan, MealPlanDay, MealPlanMeal } from "@aivo/types";
import { mealTypeLabels } from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The meal plan view.
 *
 * The plan is shown as a week of days, because a plan only makes sense when
 * the user can see the whole week and the cost of it.
 */

/** The reason why a user wants a different dish. */
export type ReplacementReason =
  | "TOO_EXPENSIVE"
  | "TOO_MUCH_COOKING"
  | "NOT_LIKED"
  | "INGREDIENTS_UNAVAILABLE"
  | "ATE_RECENTLY"
  | "SOMETHING_ELSE";

export const REPLACEMENT_REASONS: ReplacementReason[] = [
  "TOO_EXPENSIVE",
  "TOO_MUCH_COOKING",
  "NOT_LIKED",
  "INGREDIENTS_UNAVAILABLE",
  "ATE_RECENTLY",
  "SOMETHING_ELSE",
];

/**
 * A single planned meal.
 */
function PlannedMeal({
  meal,
  onReplace,
  onComplete,
  isBusy,
}: {
  meal: MealPlanMeal;
  onReplace: (meal: MealPlanMeal, reason: ReplacementReason) => void;
  onComplete: (meal: MealPlanMeal) => void;
  isBusy: boolean;
}) {
  const { locale, t } = useLocale();
  const mealLabels = mealTypeLabels(locale);

  return (
    <li
      className={`rounded-[var(--radius-card)] border p-4 ${
        meal.completed ? "border-brand/30 bg-mist" : "border-line bg-surface"
      }`}
      data-testid={`nutrition-plan-meal-${meal.id}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-brand/70">
            {mealLabels[meal.mealType]}
          </p>
          <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
            {meal.name}
          </p>
          <p className="mt-1 text-sm text-muted">
            {formatNumber(locale, meal.nutrition.calories)} kcal ·{" "}
            {formatNumber(locale, meal.nutrition.protein)}g protein ·{" "}
            {formatNumber(locale, meal.prepMinutes)} min
          </p>
        </div>
        {meal.price ? (
          <p className="shrink-0 text-sm font-semibold text-ink">
            {formatNumber(locale, meal.price.amount)} ₫
          </p>
        ) : null}
      </div>

      {meal.completed ? (
        <p
          className="mt-3 text-sm font-semibold text-brand"
          data-testid="nutrition-plan-done"
        >
          {t("nutrition.logged")}
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold text-muted transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
            disabled={isBusy}
            onClick={() => onReplace(meal, "SOMETHING_ELSE")}
            type="button"
          >
            {t("nutrition.swap")}
          </button>
          <button
            className="min-h-11 rounded-full bg-brand-surface px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
            disabled={isBusy}
            onClick={() => onComplete(meal)}
            type="button"
          >
            {t("nutrition.iAteThis")}
          </button>
        </div>
      )}
    </li>
  );
}

/**
 * A single day of the plan.
 */
function PlanDay({
  day,
  onReplace,
  onComplete,
  isBusy,
}: {
  day: MealPlanDay;
  onReplace: (meal: MealPlanMeal, reason: ReplacementReason) => void;
  onComplete: (meal: MealPlanMeal) => void;
  isBusy: boolean;
}) {
  const { locale, t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-card)] border border-line bg-canvas p-6"
      data-testid={`nutrition-plan-day-${day.dayIndex}`}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[1.0625rem] font-bold text-ink">
          {day.dayIndex === 0
            ? t("common.today")
            : t("nutrition.dayNumber", { number: day.dayIndex + 1 })}
        </h2>
        <p className="text-sm text-muted">
          {formatNumber(locale, day.nutrition.calories)} kcal ·{" "}
          {formatNumber(locale, day.estimatedCost)} ₫
        </p>
      </div>

      <ul className="mt-4 flex flex-col gap-3">
        {day.meals.map((meal) => (
          <PlannedMeal
            isBusy={isBusy}
            key={meal.id}
            meal={meal}
            onComplete={onComplete}
            onReplace={onReplace}
          />
        ))}
      </ul>
    </section>
  );
}

/**
 * The full plan.
 */
export function MealPlanView({
  plan,
  onReplace,
  onComplete,
  isBusy,
}: {
  plan: MealPlan;
  onReplace: (meal: MealPlanMeal, reason: ReplacementReason) => void;
  onComplete: (meal: MealPlanMeal) => void;
  isBusy: boolean;
}) {
  const { locale, t } = useLocale();

  return (
    <div className="flex flex-col gap-4" data-testid="nutrition-plan">
      {plan.budgetAmount ? (
        <p className="text-sm text-muted">
          {t("nutrition.budgetFor", {
            amount: formatNumber(locale, plan.budgetAmount),
            period:
              plan.period === "WEEK" ? t("nutrition.week") : t("nutrition.day"),
          })}
        </p>
      ) : null}

      {plan.days.map((day) => (
        <PlanDay
          day={day}
          isBusy={isBusy}
          key={day.dayIndex}
          onComplete={onComplete}
          onReplace={onReplace}
        />
      ))}
    </div>
  );
}
