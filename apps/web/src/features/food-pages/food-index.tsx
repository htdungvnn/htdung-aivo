import Link from "next/link";

import { formatNumber, t, type TranslationKey } from "@aivo/i18n";
import { FOOD_PAGES, type FoodPage } from "@aivo/nutrition-content";
import type { FoodCategory } from "@aivo/types";

import { FoodPageCta } from "./food-page-shell";
import { FOOD_PAGE_LOCALE, foodPagePath } from "./locale";

/**
 * The foods of the library, grouped by category in the order the library
 * lists them.
 */
function byCategory(): Array<[FoodCategory, FoodPage[]]> {
  const groups = new Map<FoodCategory, FoodPage[]>();

  for (const page of FOOD_PAGES) {
    const group = groups.get(page.food.category) ?? [];
    group.push(page);
    groups.set(page.food.category, group);
  }

  return [...groups.entries()];
}

/**
 * The index of the public calorie pages.
 */
export function FoodIndex() {
  const locale = FOOD_PAGE_LOCALE;

  return (
    <>
      <h1 className="aivo-headline text-[2.25rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[3rem]">
        {t(locale, "foodPage.indexHeading")}
      </h1>
      <p className="aivo-copy mt-4 max-w-[60ch] text-[1.0625rem] leading-[1.7] text-muted">
        {t(locale, "foodPage.indexLead", { count: FOOD_PAGES.length })}
      </p>

      <div className="mt-10 space-y-10">
        {byCategory().map(([category, pages]) => (
          <section aria-labelledby={`food-category-${category}`} key={category}>
            <h2
              className="text-[1.25rem] font-bold tracking-[-0.01em] text-ink"
              id={`food-category-${category}`}
            >
              {t(locale, `foodPage.category.${category}` as TranslationKey)}
            </h2>

            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {pages.map((page) => (
                <li key={page.slug}>
                  <Link
                    className="flex min-h-11 items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3 transition-colors hover:border-brand/40 hover:bg-mist"
                    data-testid={`food-link-${page.slug}`}
                    href={foodPagePath(page.slug)}
                  >
                    <span className="font-semibold text-ink">
                      {page.food.name}
                    </span>
                    <span className="shrink-0 text-[0.9375rem] text-muted tabular-nums">
                      {t(locale, "foodPage.servingShort", {
                        calories: formatNumber(locale, page.serving.calories),
                        grams: formatNumber(locale, page.servingGrams),
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-10 text-[0.875rem] leading-[1.6] text-muted">
        {t(locale, "foodPage.source")}
      </p>

      <FoodPageCta />
    </>
  );
}
