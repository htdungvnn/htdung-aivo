import { apiErrorMessage, type Locale, type TranslationKey } from "@aivo/i18n";

/**
 * The sentence a screen shows when a request fails.
 *
 * The API answers with a stable error code, and the code becomes a sentence
 * in the language of the visitor. A failure without a code — a network error,
 * a timeout, a malformed answer — falls back to the copy of the screen, so
 * the interface never shows a raw error.
 *
 * The function is pure, so it can be tested without a renderer.
 */
export function failureMessage(
  locale: Locale,
  translate: (key: TranslationKey) => string,
  caught: unknown,
  fallbackKey: TranslationKey,
): string {
  if (typeof caught === "object" && caught !== null && "code" in caught) {
    const code = (caught as { code: unknown }).code;

    if (typeof code === "string" && code.length > 0) {
      return apiErrorMessage(locale, code);
    }
  }

  return translate(fallbackKey);
}
