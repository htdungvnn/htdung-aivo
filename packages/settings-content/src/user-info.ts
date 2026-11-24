/**
 * The content of the information of the user.
 *
 * The page of the information of the user shows everything about the body and
 * the health of the user, with an action on every row. The rows are the same
 * on the two clients, so the catalog lives here instead of in one of them.
 *
 * The copy itself lives in `@aivo/i18n`: this package owns the structure, the
 * dictionaries own the words.
 */

import type { TranslationKey } from "@aivo/i18n";

/**
 * The sections of the information of the user.
 *
 * The order follows the body of the user, from the general to the precise:
 * first what the goal is, then the body the energy model reads.
 */
export type UserInfoSectionId =
  | "goal"
  | "targetWeight"
  | "age"
  | "physiologicalProfile"
  | "height"
  | "weight"
  | "target";

/**
 * One row of the information of the user.
 */
export type UserInfoField = {
  /** The identifier of the row. */
  id: UserInfoSectionId;
  /** The label of the row. */
  labelKey: TranslationKey;
  /**
   * The route that edits the row.
   *
   * The row never edits the value inline: the value is written on a screen
   * of its own, where the unit, the range and the keyboard are the ones of
   * the field. The row is a door, not a form.
   */
  href: string;
};

/**
 * The rows of the information of the user, in the order they are rendered.
 *
 * The list is the single source of truth for both clients: the Web page and
 * the Mobile page render the same rows, so a piece of information never
 * exists on one platform and not on the other.
 */
export const USER_INFO_FIELDS: readonly UserInfoField[] = [
  {
    id: "goal",
    labelKey: "settings.goals.primaryGoal",
    href: "/profile/goals",
  },
  {
    id: "targetWeight",
    labelKey: "settings.goals.targetWeight",
    href: "/profile/goals",
  },
  {
    id: "age",
    labelKey: "settings.body.age",
    href: "/profile/body",
  },
  {
    id: "physiologicalProfile",
    labelKey: "settings.body.physiologicalProfile",
    href: "/profile/body",
  },
  {
    id: "height",
    labelKey: "settings.body.height",
    href: "/profile/body",
  },
  {
    id: "weight",
    labelKey: "settings.body.weight",
    href: "/profile/body",
  },
] as const;
