import { useCallback } from "react";

import type { TranslationKey } from "@aivo/i18n";

import { failureMessage } from "./failure-message";
import { useLocale } from "./locale-provider";

/**
 * The sentence a screen shows when a request fails.
 *
 * The hook reads the language of the visitor and hands it to the pure
 * function, so a screen never stores a raw message in its state: it stores
 * the sentence and the sentence follows the locale.
 */
export function useFailureMessage(): (
  caught: unknown,
  fallbackKey: TranslationKey,
) => string {
  const { locale, t } = useLocale();

  return useCallback(
    (caught: unknown, fallbackKey: TranslationKey) =>
      failureMessage(locale, t, caught, fallbackKey),
    [locale, t],
  );
}
