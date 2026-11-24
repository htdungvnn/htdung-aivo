import type { TranslationKey } from "@aivo/i18n";
import type { DashboardBriefItem, DashboardBriefValues } from "@aivo/types";

/**
 * The view model of the dashboard.
 *
 * The server sends the kind of a statement and the numbers it is based on,
 * never a sentence. The view model turns those into the translation keys and
 * the values the dictionary interpolates, so the sentence is written in the
 * language of the visitor.
 */

/** The kind of a brief statement. */
type BriefKind = DashboardBriefItem["kind"];

/**
 * The key of the sentence of a brief statement.
 */
export function briefKey(kind: BriefKind): TranslationKey {
  return `dashboard.brief.${kind}` as TranslationKey;
}

/**
 * The key of a period.
 */
export function periodKey(period: string): TranslationKey {
  return `dashboard.period.${period}` as TranslationKey;
}

/**
 * The values of a brief statement, ready to be interpolated.
 *
 * A value the statement does not carry is left out, so the dictionary never
 * shows a placeholder to the visitor.
 */
export function briefValues(
  values: DashboardBriefValues,
): Record<string, string | number> {
  const result: Record<string, string | number> = {};

  if (values.current !== undefined && values.current !== null) {
    result["current"] = values.current;
  }

  if (values.previous !== undefined && values.previous !== null) {
    result["previous"] = values.previous;
  }

  if (values.target !== undefined && values.target !== null) {
    result["target"] = values.target;
  }

  return result;
}

/**
 * The key of the title of the next action of the day.
 */
export function nextActionTitleKey(kind: string): TranslationKey {
  return `dashboard.next.${kind}` as TranslationKey;
}

/**
 * The key of the reason of the next action of the day.
 *
 * The reason of a training without a length is the one of an unplanned
 * session: the sentence with the number would print an empty placeholder.
 */
export function nextActionReasonKey(
  kind: string,
  values: DashboardBriefValues = {},
): TranslationKey {
  if (
    kind === "start_workout" &&
    (values.current === undefined || values.current === null)
  ) {
    return "dashboard.next.reason.start_workout_unplanned" as TranslationKey;
  }

  return `dashboard.next.reason.${kind}` as TranslationKey;
}
