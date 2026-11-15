"use client";

import { useCallback } from "react";

import { apiErrorMessage, type TranslationKey } from "@aivo/i18n";

import { ApiError } from "@/src/lib/api";

import { useLocale } from "./locale-provider";

/**
 * The sentence a screen shows when a request fails.
 *
 * The API answers with a stable error code, and the code becomes a sentence
 * in the language of the visitor. A failure without a code — a network
 * error, a timeout, a malformed answer — falls back to the copy of the
 * screen, so the interface never shows a raw error.
 *
 * The hook returns a function, so a screen never stores a raw message in
 * its state: it stores the sentence and the sentence follows the locale.
 */
export function useFailureMessage(): (
  caught: unknown,
  fallbackKey: TranslationKey,
) => string {
  const { locale, t } = useLocale();

  return useCallback(
    (caught: unknown, fallbackKey: TranslationKey) => {
      if (caught instanceof ApiError) {
        return apiErrorMessage(locale, caught.code);
      }

      return t(fallbackKey);
    },
    [locale, t],
  );
}
