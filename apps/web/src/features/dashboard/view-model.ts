import type { TranslationKey } from "@aivo/i18n";
import type {
  DashboardBriefItem,
  DashboardBriefValues,
  DashboardRecommendation,
  NextAction,
  NextActionKind,
} from "@aivo/types";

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

/** The kind of a recommended action. */
type RecommendationKind = DashboardRecommendation["kind"];

/** The kind of the next action of the day. */
type NextActionKindValue = NextActionKind;

/**
 * The key of the sentence of a brief statement.
 */
export function briefKey(kind: BriefKind): TranslationKey {
  return `dashboard.brief.${kind}` as TranslationKey;
}

/**
 * The key of the title of a recommended action.
 */
export function actionKey(kind: RecommendationKind): TranslationKey {
  return `dashboard.action.${kind}` as TranslationKey;
}

/**
 * The key of the reason of a recommended action.
 */
export function actionReasonKey(
  kind: RecommendationKind,
  values: DashboardBriefValues = {},
): TranslationKey {
  // Without a plan the number of sessions left is unknown. The sentence with
  // the number used to print the raw "{current}" placeholder.
  if (
    kind === "start_workout" &&
    (values.current === undefined || values.current === null)
  ) {
    return "dashboard.action.reason.start_workout_unplanned" as TranslationKey;
  }

  return `dashboard.action.reason.${kind}` as TranslationKey;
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
 * The values of a recommended action, ready to be interpolated.
 */
export function actionValues(
  values: DashboardBriefValues,
): Record<string, string | number> {
  return briefValues(values);
}

/**
 * The key of the title of the next action of the day.
 */
export function nextActionTitleKey(
  kind: NextActionKindValue,
): TranslationKey {
  return `dashboard.next.${kind}` as TranslationKey;
}

/**
 * The key of the reason of the next action of the day.
 *
 * The reason of a training without a length is the one of an unplanned
 * session: the sentence with the number would print an empty placeholder.
 */
export function nextActionReasonKey(
  kind: NextActionKindValue,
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

/**
 * The next action of the day, as the view model reads it.
 */
export type NextActionView = {
  /** The key of the title of the action. */
  titleKey: TranslationKey;
  /** The key of the reason of the action. */
  reasonKey: TranslationKey;
  /** The values the sentence interpolates. */
  values: Record<string, string | number>;
  /** The address the action opens. */
  href: string;
  /** The identifier of the thing the action acts on. */
  targetId: string | null;
};

/**
 * The next action of the day, as the screen renders it.
 *
 * The function returns `null` when the day carries no plan: the screen then
 * says so instead of showing a button that leads nowhere.
 */
export function nextActionView(
  action: NextAction | null,
): NextActionView | null {
  if (!action) {
    return null;
  }

  return {
    titleKey: nextActionTitleKey(action.kind),
    reasonKey: nextActionReasonKey(action.kind, action.values),
    values: briefValues(action.values),
    href: action.href,
    targetId: action.targetId,
  };
}
