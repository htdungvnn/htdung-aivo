/**
 * The localization of AIVO.
 *
 * The Web app and the Mobile app speak the same two languages and use the
 * same words, so the copy lives in one shared package instead of being
 * written twice.
 *
 * There is no framework here on purpose. The dictionaries are plain objects,
 * the lookup is a function, and a missing key falls back to the default
 * locale instead of rendering `undefined` into the interface.
 */

import { authErrorMessage } from "./auth-error";
import { copyKey, copyText, copyTextList, copyTextParts } from "./copy-text";
import { dictionaries, en, vi, type TranslationKey } from "./dictionaries";
import { apiErrorKey, apiErrorMessage } from "./error-message";
import { formatDate, formatNumber, formatWeight, formatWeightChange } from "./format";
import { relativeTimeKey, type RelativeTimeInput } from "./relative-time";
import { longDateLabel, shortDateLabel } from "./short-date";
import {
  scheduleDayKey,
  scheduleDayShortKey,
  scheduleItemStatusKey,
  scheduleItemTypeKey,
  schedulePriorityKey,
  scheduleReasonKey,
  scheduleSkipReasonKey,
  scheduleWorkoutTimeKey,
} from "./dictionaries/schedule";
import {
  subscriptionFeatureKey,
  subscriptionPlanTaglineKey,
  type SubscriptionCopyKey,
} from "./dictionaries/subscription";
import { streakDayStateKey, missionLevelTitleKey } from "./dictionaries/missions";
import {
  weeklyDeliveryDayKey,
  weeklyDetailLevelKey,
  weeklyFocusKindKey,
  weeklyImprovementKindKey,
  weeklyInsightKindKey,
  weeklyMetricKey,
  weeklyRecoveryInputKey,
  weeklyRecoveryStateKey,
  weeklySectionKey,
  weeklyTrendKey,
  weeklyUnitKey,
} from "./dictionaries/weekly-report";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isLocale,
  localeTag,
  resolveLocale,
  type Locale,
} from "./locale";
import { translate, type TranslationVars } from "./translate";
import { copyParts, copyPartsOf, type CopyPart } from "./copy-parts";
import {
  weeklyComparisonLabel,
  weeklyMetricLabel,
  weeklyMetricValue,
} from "./weekly-report-format";
export {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  apiErrorKey,
  apiErrorMessage,
  authErrorMessage,
  copyKey,
  copyParts,
  copyPartsOf,
  copyText,
  copyTextList,
  copyTextParts,
  dictionaries,
  en,
  formatDate,
  formatNumber,
  formatWeight,
  formatWeightChange,
  isLocale,
  localeTag,
  longDateLabel,
  missionLevelTitleKey,
  relativeTimeKey,
  resolveLocale,
  scheduleDayKey,
  scheduleDayShortKey,
  scheduleItemStatusKey,
  scheduleItemTypeKey,
  schedulePriorityKey,
  scheduleReasonKey,
  scheduleSkipReasonKey,
  scheduleWorkoutTimeKey,
  shortDateLabel,
  streakDayStateKey,
  subscriptionFeatureKey,
  subscriptionPlanTaglineKey,
  vi,
  weeklyComparisonLabel,
  weeklyDeliveryDayKey,
  weeklyDetailLevelKey,
  weeklyFocusKindKey,
  weeklyImprovementKindKey,
  weeklyInsightKindKey,
  weeklyMetricKey,
  weeklyMetricLabel,
  weeklyMetricValue,
  weeklyRecoveryInputKey,
  weeklyRecoveryStateKey,
  weeklySectionKey,
  weeklyTrendKey,
  weeklyUnitKey,
};
export type {
  CopyPart,
  Locale,
  RelativeTimeInput,
  SubscriptionCopyKey,
  TranslationKey,
  TranslationVars,
};

/**
 * Translate a key into the given locale.
 *
 * The lookup falls back to the default locale and finally to the key itself,
 * so a missing translation degrades into a visible key rather than into an
 * empty interface.
 */
export function t(
  locale: Locale,
  key: TranslationKey,
  vars?: TranslationVars,
): string {
  return translate(dictionaries, locale, key, vars);
}
