import type { Metadata } from "next";

import { t } from "@aivo/i18n";

import { FoodIndex } from "@/src/features/food-pages/food-index";
import { FoodPageShell } from "@/src/features/food-pages/food-page-shell";
import {
  FOOD_PAGE_LOCALE,
  FOOD_PAGES_PATH,
} from "@/src/features/food-pages/locale";

const title = t(FOOD_PAGE_LOCALE, "foodPage.indexTitle");
const description = t(FOOD_PAGE_LOCALE, "foodPage.indexDescription");

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: FOOD_PAGES_PATH },
  openGraph: { title, description, url: FOOD_PAGES_PATH, locale: "vi_VN" },
};

/**
 * The public index of the calorie pages. It needs no account.
 */
export default function FoodIndexPage() {
  return (
    <FoodPageShell>
      <FoodIndex />
    </FoodPageShell>
  );
}
