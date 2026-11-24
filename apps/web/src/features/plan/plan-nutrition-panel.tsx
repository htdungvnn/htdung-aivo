"use client";

import Link from "next/link";
import { Utensils } from "lucide-react";

import type { NutritionDiary } from "@aivo/types";
import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The panel of the nutrition.
 *
 * The panel shows the energy of the day against its target and the meals the
 * user already logged. Every number comes from the server: the panel never
 * adds a macro and never decides whether a meal fits the target.
 */
export function PlanNutritionPanel({
  diary,
  testId,
}: {
  /** The diary of the day, as the server sent it. */
  diary: NutritionDiary | null;
  testId?: string;
}) {
  const { locale, t } = useLocale();

  const number = (value: number): string => formatNumber(locale, value);

  const consumed = diary?.consumed ?? null;
  const target = diary?.target ?? null;

  const ratio =
    consumed && target && target.calories > 0
      ? consumed.calories / target.calories
      : null;

  return (
    <section
      className="flex flex-col gap-5 rounded-[var(--radius-panel)] border border-line bg-surface/80 p-6 backdrop-blur-xl"
      data-testid={testId}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">
            {t("web.plan.nutrition.title")}
          </h2>

          {consumed && target ? (
            <p
              className="text-2xl font-extrabold tracking-[-0.03em] text-ink tabular-nums"
              data-testid="plan-nutrition-energy"
            >
              {number(Math.round(consumed.calories))}
              <span className="text-sm font-bold text-muted">
                {" "}
                / {number(Math.round(target.calories))} kcal
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted" data-testid="plan-nutrition-missing">
              {t("web.plan.nutrition.missing")}
            </p>
          )}
        </div>

        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-control)] bg-surface-alt text-brand">
          <Utensils aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
        </span>
      </div>

      {ratio !== null ? (
        <div
          aria-label={t("web.plan.nutrition.title")}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={Math.round(Math.min(1, ratio) * 100)}
          className="h-2.5 w-full overflow-hidden rounded-full bg-surface-alt"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-brand-surface"
            style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
          />
        </div>
      ) : null}

      {consumed && target ? (
        <dl className="grid grid-cols-3 gap-3">
          <Macro
            label={t("nutrition.macroProtein")}
            testId="plan-nutrition-protein"
            value={`${number(Math.round(consumed.protein))} / ${number(Math.round(target.proteinGrams))} g`}
          />
          <Macro
            label={t("nutrition.macroCarbs")}
            testId="plan-nutrition-carbs"
            value={`${number(Math.round(consumed.carbohydrates))} / ${number(Math.round(target.carbohydrateGrams))} g`}
          />
          <Macro
            label={t("nutrition.macroFat")}
            testId="plan-nutrition-fat"
            value={`${number(Math.round(consumed.fat))} / ${number(Math.round(target.fatGrams))} g`}
          />
        </dl>
      ) : null}

      {diary && diary.meals.length > 0 ? (
        <ul className="flex flex-col gap-2" data-testid="plan-nutrition-meals">
          {diary.meals.map((meal) => (
            <li
              className="flex items-baseline justify-between gap-3 border-t border-line pt-2 text-sm"
              key={meal.id}
            >
              <span className="min-w-0 truncate text-ink">
                {meal.foods.map((food) => food.name).join(", ")}
              </span>

              <span className="shrink-0 text-xs text-muted tabular-nums">
                {number(Math.round(meal.nutrition.calories))} kcal
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <Link
        className="inline-flex min-h-11 w-fit items-center rounded-full border border-line px-5 text-sm font-semibold text-ink transition-colors hover:border-brand/40"
        data-testid="plan-nutrition-open"
        href="/plan/nutrition"
      >
        {t("web.plan.nutrition.open")}
      </Link>
    </section>
  );
}

/**
 * One macro of the day.
 */
function Macro({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div
      className="flex flex-col gap-1 rounded-[var(--radius-card)] bg-surface-alt px-3 py-2.5"
      data-testid={testId}
    >
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="text-sm font-semibold text-ink tabular-nums">{value}</dd>
    </div>
  );
}
