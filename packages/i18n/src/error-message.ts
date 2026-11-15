import { dictionaries, type TranslationKey } from "./dictionaries";
import type { Locale } from "./locale";

/**
 * The dictionary key of a generic failure.
 */
const GENERIC_KEY = "errors.generic" as TranslationKey;

/**
 * The dictionary key of an API error code.
 *
 * An unknown code falls back to the generic key, so a code from a newer
 * server never reaches the interface as a raw string.
 */
export function apiErrorKey(code: string | undefined | null): TranslationKey {
  if (typeof code !== "string" || code.length === 0) {
    return GENERIC_KEY;
  }

  const key = `errors.${code}` as TranslationKey;

  return key in dictionaries.vi ? key : GENERIC_KEY;
}

/**
 * The localized explanation of an API failure.
 *
 * The API answers with a stable error code. The client turns it into a
 * sentence in the language of the visitor. An unknown code, a missing code
 * and a runtime failure all fall back to the generic message, so the
 * interface never shows a raw error.
 */
export function apiErrorMessage(
  locale: Locale,
  code: string | undefined | null,
): string {
  return dictionaries[locale][apiErrorKey(code)];
}
