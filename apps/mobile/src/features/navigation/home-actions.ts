import type { TranslationKey } from "@aivo/i18n";

/**
 * The actions of the signed-in home screen.
 *
 * The module holds the actions of the home screen as data, so the screen
 * renders them and a test can read them without rendering anything.
 *
 * The rule of the specification is simple: the primary action of the screen
 * sits above the content, and the sign-out does not live on the home screen
 * at all — it belongs to the profile.
 */
export type HomeAction = {
  /** The id of the action. */
  id: "coach" | "settings";
  /** The label of the action. */
  labelKey: TranslationKey;
  /** The route the action opens. */
  href: "/coach" | "/profile/settings";
  /** The visual weight of the action. */
  variant: "primary" | "secondary";
  /** The test id of the action. */
  testID: string;
};

/**
 * The actions of the home screen, in the order they are rendered.
 *
 * The coach comes first: it is the primary action of the screen, so it sits
 * above the dashboard and it is the only action with the primary weight.
 */
export const HOME_ACTIONS: readonly HomeAction[] = [
  {
    id: "coach",
    labelKey: "mobile.coach.title",
    href: "/coach",
    variant: "primary",
    testID: "home-coach",
  },
  {
    id: "settings",
    labelKey: "mobile.settings",
    href: "/profile/settings",
    variant: "secondary",
    testID: "home-settings",
  },
];

/**
 * The icon of a row of the profile.
 *
 * The icon is a vector symbol of the Ionicons set, so it is tinted by the
 * theme and never looks different from the navigation of the app.
 */
export type ProfileRowIcon = "diamond" | "options" | "log-out";

/**
 * The rows of the profile destination.
 *
 * The profile owns the subscription, the settings and the sign-out, so the
 * home screen does not have to carry them.
 */
export type ProfileRow = {
  /** The id of the row. */
  id: "subscription" | "settings" | "sign-out";
  /** The label of the row. */
  labelKey: TranslationKey;
  /** The route the row opens, or `null` when the row is an action. */
  href: "/profile/subscription" | "/profile/settings" | null;
  /** The icon of the row. */
  icon: ProfileRowIcon;
  /** The test id of the row. */
  testID: string;
};

/**
 * The rows of the profile destination, in the order they are rendered.
 */
export const PROFILE_ROWS: readonly ProfileRow[] = [
  {
    id: "subscription",
    labelKey: "subscription.title",
    href: "/profile/subscription",
    icon: "diamond",
    testID: "profile-subscription-link",
  },
  {
    id: "settings",
    labelKey: "mobile.settings",
    href: "/profile/settings",
    icon: "options",
    testID: "profile-settings-link",
  },
  {
    id: "sign-out",
    labelKey: "auth.signOut",
    href: null,
    icon: "log-out",
    testID: "profile-sign-out",
  },
];
