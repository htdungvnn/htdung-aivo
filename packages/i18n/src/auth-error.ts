import type { AuthErrorCode } from "@aivo/types";

import { dictionaries, type TranslationKey } from "./dictionaries";
import type { Locale } from "./locale";

/**
 * The localized explanation of an authentication error.
 *
 * The API answers with a stable error code. The client turns it into a
 * sentence in the language of the visitor. An unknown code falls back to the
 * generic message, so a raw code never reaches the interface.
 */
export function authErrorMessage(
  locale: Locale,
  code: AuthErrorCode | string,
): string {
  const key = `auth.error.${code}` as TranslationKey;
  const dictionary = dictionaries[locale];

  if (key in dictionary) {
    return dictionary[key];
  }

  return dictionaries[locale]["auth.error.AUTH_INTERNAL_ERROR"];
}
