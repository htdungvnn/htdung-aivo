import type { TranslationKey } from "@aivo/i18n";

/**
 * The dimensions of the analysis.
 *
 * The analysis is read in two ways: as a whole, on the overview, and one
 * dimension at a time, on the screen of a single subject. The dimensions
 * below are the second way, and both clients build their route on them, so
 * the Web app and the Mobile app answer the same question on the same path.
 */

/** A dimension of the analysis. */
export type AnalysisDimension =
  | "body"
  | "nutrition"
  | "workout"
  | "movement"
  | "recovery"
  | "insights";

/** Every dimension of the analysis, in the order they are read. */
export const ANALYSIS_DIMENSIONS: readonly AnalysisDimension[] = [
  "body",
  "nutrition",
  "workout",
  "movement",
  "recovery",
  "insights",
];

/**
 * True when the value is a dimension of the analysis.
 *
 * The value comes from a URL, so it is untrusted until this check accepts
 * it. An unknown dimension never reaches a screen.
 */
export function isAnalysisDimension(
  value: unknown,
): value is AnalysisDimension {
  return (
    typeof value === "string" &&
    (ANALYSIS_DIMENSIONS as readonly string[]).includes(value)
  );
}

/**
 * The title of a dimension.
 */
export function dimensionKey(dimension: AnalysisDimension): TranslationKey {
  return `analysis.section.${dimension}` as TranslationKey;
}

/**
 * The name of a dimension on the mobile navigation.
 */
export function mobileDimensionKey(
  dimension: AnalysisDimension,
): TranslationKey {
  return `mobile.analysis.${dimension}` as TranslationKey;
}
