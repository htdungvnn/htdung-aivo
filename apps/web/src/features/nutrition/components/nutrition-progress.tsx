"use client";

import type { NutritionSummary, NutritionTarget } from "@aivo/types";
import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The nutrition progress of a day.
 *
 * The bars show progress toward the target, not a reward for eating less. A
 * value that goes past the target is marked as such instead of being clamped
 * away, because the user needs to see that they went over.
 *
 * A day the user has not logged yet is not a day of zero calories. The
 * headline shows a dash instead of a zero, so the user does not read the
 * screen as "you ate nothing and you failed".
 */
type MacroRow = {
  label: string;
  current: number;
  target: number;
  unit: string;
};

/**
 * The headline of the day: the calories consumed against the target.
 */
export function CalorieHeadline({
  consumed,
  isEmpty = false,
  target,
}: {
  consumed: NutritionSummary;
  /** True when the user logged nothing at all today. */
  isEmpty?: boolean;
  target: NutritionTarget | null;
}) {
  const { locale, t } = useLocale();

  if (!target) {
    return (
      <div data-testid="nutrition-no-target">
        <p className="text-sm font-semibold tracking-wide text-brand/70">
          {t("common.today").toUpperCase()}
        </p>
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
          {t("nutrition.noTargetYet")}
        </p>
      </div>
    );
  }

  const ratio = target.calories === 0 ? 0 : consumed.calories / target.calories;

  return (
    <div data-testid="nutrition-calorie-headline">
      <p className="text-sm font-semibold tracking-wide text-brand/70">
        {t("common.today").toUpperCase()}
      </p>
      <p className="mt-3 text-[3rem] leading-none font-extrabold tracking-[-0.04em] text-ink">
        {isEmpty ? t("nutrition.unknownValue") : formatNumber(locale, consumed.calories)}
        <span className="text-[1.25rem] font-bold text-muted">
          {" "}
          / {formatNumber(locale, target.calories)} kcal
        </span>
      </p>
      <div
        aria-label={t("common.percentOfTarget", {
          percent: Math.round(ratio * 100),
        })}
        aria-valuemax={target.calories}
        aria-valuemin={0}
        aria-valuenow={consumed.calories}
        className="mt-5 h-3 w-full overflow-hidden rounded-full bg-mist"
        role="progressbar"
      >
        <div
          className={`h-full rounded-full transition-[width] ${
            ratio > 1 ? "bg-accent" : "bg-brand-surface"
          }`}
          data-testid="nutrition-calorie-bar"
          style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
        />
      </div>
      {ratio > 1 ? (
        <p
          className="mt-3 text-sm text-muted"
          data-testid="nutrition-over-target"
        >
          {t("nutrition.overTarget")}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The macronutrient rows.
 */
export function MacroRows({
  consumed,
  isEmpty = false,
  target,
}: {
  consumed: NutritionSummary;
  /** True when the user logged nothing at all today. */
  isEmpty?: boolean;
  target: NutritionTarget | null;
}) {
  const { locale, t } = useLocale();

  if (!target) {
    return null;
  }

  const rows: MacroRow[] = [
    {
      label: t("nutrition.macroProtein"),
      current: consumed.protein,
      target: target.proteinGrams,
      unit: "g",
    },
    {
      label: t("nutrition.macroCarbs"),
      current: consumed.carbohydrates,
      target: target.carbohydrateGrams,
      unit: "g",
    },
    {
      label: t("nutrition.macroFat"),
      current: consumed.fat,
      target: target.fatGrams,
      unit: "g",
    },
  ];

  return (
    <ul className="flex flex-col gap-4" data-testid="nutrition-macro-rows">
      {rows.map((row) => {
        const ratio = row.target === 0 ? 0 : row.current / row.target;

        return (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-muted">
                {row.label}
              </span>
              <span className="text-[0.9375rem] font-semibold text-ink">
                {isEmpty
                  ? t("nutrition.unknownValue")
                  : `${formatNumber(locale, Math.round(row.current))} / ${formatNumber(
                      locale,
                      Math.round(row.target),
                    )}`}
                {row.unit}
              </span>
            </div>
            <div
              aria-label={`${row.label}: ${Math.round(row.current)} of ${Math.round(row.target)}${row.unit}`}
              aria-valuemax={Math.round(row.target)}
              aria-valuemin={0}
              aria-valuenow={Math.round(row.current)}
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist"
              role="progressbar"
            >
              <div
                className={`h-full rounded-full ${ratio > 1 ? "bg-accent" : "bg-brand-surface/70"}`}
                style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
