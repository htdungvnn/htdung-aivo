import { DEFAULT_LOCALE, type Locale } from "@aivo/i18n";

/**
 * The language of the public calorie pages.
 *
 * The pages are rendered on the server for search engines, before the
 * preference of the visitor is known, so they speak the default language of
 * AIVO: Vietnamese, the language of the searches they answer.
 */
export const FOOD_PAGE_LOCALE: Locale = DEFAULT_LOCALE;

/** The public path of the calorie pages. */
export const FOOD_PAGES_PATH = "/calo";

/** The public path of the page of one food. */
export function foodPagePath(slug: string): string {
  return `${FOOD_PAGES_PATH}/${slug}`;
}
