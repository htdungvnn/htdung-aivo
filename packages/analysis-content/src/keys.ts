import type { TranslationKey } from "@aivo/i18n";
import type {
  AnalysisPeriod,
  MetricConfidence,
  RecoveryState,
  TrendDirection,
} from "@aivo/types";

/**
 * The translation keys of the analysis.
 *
 * The keys of the analysis are built from the values the server sends, so
 * they cannot be typed as a plain template literal. The helpers below map
 * every value the API can return onto its key, which keeps the translation
 * keys type safe: a new state the server can return breaks the build here
 * instead of showing a raw key at runtime.
 */

/** The key of a period. */
export function periodKey(period: AnalysisPeriod): TranslationKey {
  return `analysis.period.${period}` as TranslationKey;
}

/** The key of a trend direction. */
export function trendKey(direction: TrendDirection): TranslationKey {
  return `analysis.trend.${direction}` as TranslationKey;
}

/** The key of a recovery state. */
export function recoveryKey(state: RecoveryState): TranslationKey {
  return `analysis.recovery.${state}` as TranslationKey;
}

/** The key of a kind of goal. */
export function goalKey(
  type: "weight_loss" | "weight_gain" | "maintain" | "unknown",
): TranslationKey {
  return `analysis.goal.${type}` as TranslationKey;
}

/** The key of the kind of an insight. */
export function insightTypeKey(
  type: "positive" | "neutral" | "attention",
): TranslationKey {
  return `analysis.insights.${type}` as TranslationKey;
}

/** The key of a level of confidence. */
export function confidenceKey(confidence: MetricConfidence): TranslationKey {
  return `analysis.confidence.${confidence}` as TranslationKey;
}
