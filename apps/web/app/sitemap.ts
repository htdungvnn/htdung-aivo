import type { MetadataRoute } from "next";

import { AIVO_WEB_URL } from "@aivo/navigation";
import { FOOD_PAGES } from "@aivo/nutrition-content";

import {
  FOOD_PAGES_PATH,
  foodPagePath,
} from "@/src/features/food-pages/locale";
import {
  LEGAL_DOCUMENTS,
  LEGAL_PATH,
  legalPath,
} from "@/src/features/legal/documents";

/**
 * The public pages a search engine may index.
 *
 * Only the pages a visitor can read without an account are listed: the home
 * page, the sign-in and the calorie pages.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, AIVO_WEB_URL).toString();

  return [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url(FOOD_PAGES_PATH), changeFrequency: "monthly", priority: 0.8 },
    ...FOOD_PAGES.map((page) => ({
      url: url(foodPagePath(page.slug)),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: url(LEGAL_PATH), changeFrequency: "yearly", priority: 0.3 },
    ...LEGAL_DOCUMENTS.map((document) => ({
      url: url(legalPath(document.slug)),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    { url: url("/login"), changeFrequency: "yearly", priority: 0.3 },
  ];
}
