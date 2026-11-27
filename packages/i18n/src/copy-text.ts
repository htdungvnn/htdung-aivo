import type { CopyDescriptor, CopyVars } from "@aivo/types";

import { dictionaries, type TranslationKey } from "./dictionaries";
import { copyParts, type CopyPart } from "./copy-parts";
import { translate, type TranslationVars } from "./translate";
import type { Locale } from "./locale";

/**
 * The rendering of a copy descriptor.
 *
 * The deterministic engine returns a descriptor instead of a sentence, and
 * this helper turns it into a sentence in the language of the reader. The
 * Web app and the Mobile app use the same helper, so a sentence reads the
 * same way in both.
 *
 * A descriptor whose key is unknown renders as the key itself, so a missing
 * translation is visible instead of silently empty.
 */
export function copyText(
  locale: Locale,
  descriptor: CopyDescriptor | null | undefined,
): string {
  if (!descriptor) {
    return "";
  }

  return translate(
    dictionaries,
    locale,
    descriptor.key,
    resolveVars(locale, descriptor.vars),
  );
}

/**
 * The rendering of a list of copy descriptors.
 *
 * The parts are joined with a space, so a summary reads as one paragraph.
 */
export function copyTextList(
  locale: Locale,
  descriptors: readonly (CopyDescriptor | null | undefined)[],
): string {
  return descriptors
    .map((descriptor) => copyText(locale, descriptor))
    .filter((text) => text.length > 0)
    .join(" ");
}

/**
 * The key of a copy descriptor, as a translation key.
 *
 * A helper that needs the key itself, for example to build another key, uses
 * this. The cast is safe because the dictionary is the only source of the
 * keys and the suite of the dictionary proves that every key exists in both
 * languages.
 */
export function copyKey(
  descriptor: CopyDescriptor | null | undefined,
): TranslationKey | null {
  return descriptor ? (descriptor.key as TranslationKey) : null;
}

/**
 * The rendering of a copy descriptor, as the parts of its sentence.
 *
 * A descriptor whose key is unknown renders as the key itself, so a missing
 * translation is visible instead of silently empty. The parts of the
 * sentence carry the emphasis the copy wrote in them, so the client never
 * has to know which words are the important ones.
 */
export function copyTextParts(
  locale: Locale,
  descriptor: CopyDescriptor | null | undefined,
): CopyPart[] {
  if (!descriptor) {
    return [];
  }

  return copyParts(
    translate(dictionaries, locale, descriptor.key, resolveVars(locale, descriptor.vars)),
  );
}

/**
 * The variables of a descriptor, with the nested keys resolved.
 *
 * A variable may carry the key of another sentence, so a sentence can name
 * another one without repeating its words. A value that is not a key of the
 * dictionary is left as it is, so a number never turns into a sentence.
 */
function resolveVars(
  locale: Locale,
  vars: CopyVars | undefined,
): TranslationVars | undefined {
  if (!vars) {
    return undefined;
  }

  const resolved: TranslationVars = {};

  for (const [name, value] of Object.entries(vars)) {
    resolved[name] =
      typeof value === "string" && isKnownKey(value)
        ? translate(dictionaries, locale, value)
        : value;
  }

  return resolved;
}

/**
 * True when the string is a key of the dictionary.
 */
function isKnownKey(value: string): boolean {
  return Object.prototype.hasOwnProperty.call(dictionaries.vi, value);
}

export type { CopyDescriptor, CopyVars, CopyPart };
