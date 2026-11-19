import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { formatNumber, t } from "@aivo/i18n";
import { findFoodPage } from "@aivo/nutrition-content";

import { FoodDetail } from "@/src/features/food-pages/food-detail";
import { FoodPageShell } from "@/src/features/food-pages/food-page-shell";
import {
  FOOD_PAGE_LOCALE,
  foodPagePath,
} from "@/src/features/food-pages/locale";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = findFoodPage(slug);

  if (!page) {
    return {};
  }

  const locale = FOOD_PAGE_LOCALE;
  const vars = {
    name: page.food.name,
    grams: formatNumber(locale, page.servingGrams),
    calories: formatNumber(locale, page.serving.calories),
    protein: formatNumber(locale, page.serving.protein),
    carbohydrates: formatNumber(locale, page.serving.carbohydrates),
    fat: formatNumber(locale, page.serving.fat),
  };
  const title = t(locale, "foodPage.metaTitle", vars);
  const description = t(locale, "foodPage.metaDescription", vars);
  const path = foodPagePath(page.slug);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, locale: "vi_VN" },
  };
}

/**
 * The public calorie page of one food of the library. It needs no account.
 */
export default async function FoodPageRoute({ params }: Props) {
  const { slug } = await params;
  const page = findFoodPage(slug);

  if (!page) {
    notFound();
  }

  return (
    <FoodPageShell>
      <FoodDetail page={page} />
    </FoodPageShell>
  );
}
