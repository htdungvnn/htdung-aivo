import type { TranslationKey } from "@aivo/i18n";
import type {
  DashboardBriefItem,
  DashboardBriefValues,
  DashboardRecommendation,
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
 * The screen a recommended action opens.
 *
 * The route follows what the action is about, as the cross-feature map of
 * the navigation specification says: the workout of the day lives in the
 * Plan, and only the question to the coach opens the chat. The workout used
 * to open the chat of the Coach.
 */
export function actionRoute(kind: RecommendationKind): string {
  switch (kind) {
    case "start_workout":
      return "/plan/workout";
    case "log_meal":
    case "add_protein":
      return "/plan/nutrition";
    case "ask_coach":
      return "/coach";
    default:
      return "/progress";
  }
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
