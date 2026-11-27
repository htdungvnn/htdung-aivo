/**
 * The parts of a sentence.
 *
 * The design of the guide highlights the few words that carry the meaning of
 * a sentence: the angle of the toes, the depth of the squat, the moment the
 * hips lock out. A sentence that highlights nothing is still a sentence, and
 * a client that never reads the parts still shows the whole sentence.
 *
 * The highlighting is written in the copy itself, between two asterisks, so
 * the words and the emphasis travel together and can never drift apart:
 *
 *     "Hạ hông xuống *ngang hoặc sâu hơn đầu gối 90°*."
 *
 * The marker is a part of the copy, not of the code, so the Web app and the
 * Mobile app read the same emphasis without either of them knowing which
 * words it is.
 */

import { translate, type TranslationVars } from "./translate";

/**
 * A part of a sentence.
 *
 * A part is either the plain text of the sentence or the words the design
 * highlights.
 */
export type CopyPart = {
  /** The words of the part. */
  text: string;
  /** Whether the design highlights these words. */
  highlighted: boolean;
};

/**
 * The marker that opens and closes a highlighted run of words.
 */
const HIGHLIGHT_MARKER = "*";

/**
 * Split a sentence into its parts.
 *
 * The sentence is split on the markers, and an unmatched marker is treated
 * as plain text: a typo in the copy never hides the words of a sentence.
 *
 * @param message The sentence, with its markers.
 * @returns The parts of the sentence, in the order they are written.
 */
export function copyParts(
  message: string,
): CopyPart[] {
  if (!message.includes(HIGHLIGHT_MARKER)) {
    return message.length > 0 ? [{ text: message, highlighted: false }] : [];
  }

  const parts: CopyPart[] = [];
  const segments = message.split(HIGHLIGHT_MARKER);

  segments.forEach((segment, index) => {
    if (segment.length === 0) {
      return;
    }

    // Every odd segment is a highlighted run, because the markers open and
    // close it. A sentence with an odd number of markers ends inside a
    // highlighted run, and that run is still highlighted.
    parts.push({ text: segment, highlighted: index % 2 === 1 });
  });

  return parts;
}

/**
 * Translate a sentence and split it into its parts.
 *
 * @param dictionaries The dictionaries of the app.
 * @param locale The language of the reader.
 * @param key The key of the sentence.
 * @param vars The numbers the sentence is based on.
 * @returns The parts of the sentence.
 */
export function copyPartsOf(
  dictionaries: Record<string, Record<string, string>>,
  locale: string,
  key: string,
  vars?: TranslationVars,
): CopyPart[] {
  return copyParts(translate(dictionaries, locale, key, vars));
}
