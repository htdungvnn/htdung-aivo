import Link from "next/link";

import { formatNumber, t, type TranslationKey } from "@aivo/i18n";
import { relatedFoodPages, type FoodPage } from "@aivo/nutrition-content";
import type { NutritionSummary } from "@aivo/types";

import { FoodPageCta } from "./food-page-shell";
import { FOOD_PAGE_LOCALE, FOOD_PAGES_PATH, foodPagePath } from "./locale";

const ROWS: Array<{
  key: keyof NutritionSummary;
  label: TranslationKey;
  unit: string;
}> = [
  { key: "calories", label: "foodPage.calories", unit: "kcal" },
  { key: "protein", label: "foodPage.protein", unit: "g" },
  { key: "carbohydrates", label: "foodPage.carbohydrates", unit: "g" },
  { key: "fat", label: "foodPage.fat", unit: "g" },
  { key: "fiber", label: "foodPage.fiber", unit: "g" },
];

/**
 * The public calorie page of one food.
 *
 * The page answers the question of its title in its first sentence, then
 * shows the nutrition of a serving and of 100 grams. Every number comes from
 * the library through `@aivo/nutrition-content`; the page computes nothing.
 */
export function FoodDetail({ page }: { page: FoodPage }) {
  const locale = FOOD_PAGE_LOCALE;
  const name = page.food.name;
  const related = relatedFoodPages(page, 6);
  const value = (amount: number, unit: string) =>
    `${formatNumber(locale, amount)} ${unit}`;

  return (
    <>
      <nav aria-label={t(locale, "foodPage.breadcrumb")}>
        <Link
          className="inline-flex min-h-11 items-center text-[0.9375rem] font-semibold text-brand hover:opacity-80"
          href={FOOD_PAGES_PATH}
        >
          ← {t(locale, "foodPage.backToIndex")}
        </Link>
      </nav>

      <p className="mt-4 text-[0.9375rem] font-semibold text-brand/70">
        {t(locale, `foodPage.category.${page.food.category}` as TranslationKey)}
      </p>
      <h1 className="aivo-headline mt-2 text-[2.25rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[3rem]">
        {t(locale, "foodPage.heading", { name })}
      </h1>

      <p
        className="aivo-copy mt-5 max-w-[60ch] text-[1.1875rem] leading-[1.6] text-ink"
        data-testid="food-answer"
      >
        {t(locale, "foodPage.answer", {
          name,
          grams: formatNumber(locale, page.servingGrams),
          calories: formatNumber(locale, page.serving.calories),
        })}
      </p>

      <div className="mt-8 overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
        <table className="w-full text-left text-[0.9375rem]">
          <caption className="sr-only">
            {t(locale, "foodPage.tableCaption", { name })}
          </caption>
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="px-3 py-3 font-semibold sm:px-4" scope="col">
                {t(locale, "foodPage.nutrient")}
              </th>
              <th className="px-3 py-3 text-right font-semibold sm:px-4" scope="col">
                {t(locale, "foodPage.perServing", {
                  grams: formatNumber(locale, page.servingGrams),
                })}
              </th>
              <th className="px-3 py-3 text-right font-semibold sm:px-4" scope="col">
                {t(locale, "foodPage.per100g")}
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr className="border-b border-line last:border-0" key={row.key}>
                <th className="whitespace-nowrap px-3 py-3 font-medium text-ink sm:px-4" scope="row">
                  {t(locale, row.label)}
                </th>
                <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-ink tabular-nums sm:px-4">
                  {value(page.serving[row.key], row.unit)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right text-muted tabular-nums sm:px-4">
                  {value(page.per100g[row.key], row.unit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-[0.875rem] leading-[1.6] text-muted">
        {t(locale, "foodPage.source")}
      </p>

      <FoodPageCta />

      {related.length > 0 ? (
        <section aria-labelledby="food-related-heading" className="mt-12">
          <h2
            className="text-[1.25rem] font-bold tracking-[-0.01em] text-ink"
            id="food-related-heading"
          >
            {t(locale, "foodPage.related")}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {related.map((candidate) => (
              <li key={candidate.slug}>
                <Link
                  className="flex min-h-11 items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3 transition-colors hover:border-brand/40 hover:bg-mist"
                  href={foodPagePath(candidate.slug)}
                >
                  <span className="font-semibold text-ink">
                    {candidate.food.name}
                  </span>
                  <span className="shrink-0 text-[0.9375rem] text-muted tabular-nums">
                    {t(locale, "foodPage.servingShort", {
                      calories: formatNumber(locale, candidate.serving.calories),
                      grams: formatNumber(locale, candidate.servingGrams),
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
