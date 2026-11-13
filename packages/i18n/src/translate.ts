/**
 * The translation lookup of AIVO.
 *
 * The dictionaries are plain objects. There is no runtime framework, no
 * message compiler and no network request: a key that exists is a string, and
 * a key that does not exist falls back instead of rendering `undefined`.
 */

/** The values a placeholder can be replaced with. */
export type TranslationVars = Record<string, string | number>;

/**
 * The interpolation pattern of a message.
 *
 * A placeholder is written as `{name}` and is replaced by the value of the
 * `name` variable. The braces are deliberate: they never collide with the
 * punctuation or the currency symbols that appear in the copy.
 */
const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Replace the placeholders of a message.
 *
 * A placeholder without a value is left in place, so a missing variable is
 * visible in the interface instead of silently rendering an empty gap.
 */
function interpolate(message: string, vars?: TranslationVars): string {
  if (!vars) {
    return message;
  }

  return message.replace(PLACEHOLDER, (match, key: string) => {
    const value = vars[key];
    return value === undefined ? match : String(value);
  });
}

/**
 * Translate a key.
 *
 * The lookup falls back to the default locale and finally to the key itself,
 * so a missing translation degrades into a visible key rather than into an
 * empty interface.
 */
export function translate(
  dictionaries: Record<string, Record<string, string>>,
  locale: string,
  key: string,
  vars?: TranslationVars,
): string {
  const message =
    dictionaries[locale]?.[key] ?? dictionaries["vi"]?.[key] ?? dictionaries["en"]?.[key];

  if (typeof message !== "string") {
    return key;
  }

  return interpolate(message, vars);
}
