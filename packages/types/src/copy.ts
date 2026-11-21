/**
 * The shared copy contract of AIVO.
 *
 * The deterministic engine calculates numbers, never sentences. A sentence that
 * reaches a user is therefore never a string in a response: it is a copy
 * descriptor, so the client can render it in the language of the reader.
 *
 * The rule this package encodes:
 *
 * - `packages/analytics` decides WHICH sentence applies and WHICH numbers it
 *   is based on. It never writes the words.
 * - `packages/i18n` holds the words, in every locale.
 * - The API returns the descriptor. The client renders it.
 *
 * The only exception is the weekly report email: it is rendered on the
 * server, outside of any app, so it carries its own copy.
 */

/** The values a placeholder of a copy can be replaced with. */
export type CopyVars = Record<string, string | number>;

/**
 * A sentence of the interface, described instead of written.
 *
 * The descriptor names the sentence and the numbers it is based on. The
 * client turns it into a sentence with the dictionary of its locale, so the
 * same report reads as Vietnamese in Vietnam and as English in the rest of
 * the world.
 *
 * `key` is the identifier of the sentence in the dictionary. It is a plain
 * string rather than a `TranslationKey`, because the engine must not depend
 * on the dictionary package: the dictionary lives above the engine.
 */
export type CopyDescriptor = {
  /** The identifier of the sentence in the dictionary. */
  key: string;
  /** The numbers the sentence is based on. */
  vars?: CopyVars;
};

/**
 * A sentence of the interface, or `null`.
 *
 * A part of the interface that may carry no sentence uses this shape, so the
 * clients never test a string against an empty string.
 */
export type NullableCopyDescriptor = CopyDescriptor | null;
