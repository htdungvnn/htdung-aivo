/**
 * The content of the settings of AIVO.
 *
 * The profile of a user is spread over several screens: the goals, the
 * preferences, the notifications, the privacy, the integrations and the
 * email. The two clients have to show the same sections in the same order and
 * have to tell the same story about what AIVO stores, so the catalog lives
 * here instead of in one of the clients.
 *
 * The copy itself lives in `@aivo/i18n`: this package owns the structure, the
 * dictionaries own the words.
 */

import type { TranslationKey } from "@aivo/i18n";

/**
 * The sections of the profile.
 *
 * The order is the order of the navigation specification: the data of the
 * user first, then the preferences, then the account.
 */
export type ProfileSectionId =
  | "personal"
  | "body"
  | "goals"
  | "preferences"
  | "notifications"
  | "privacy"
  | "integrations"
  | "appearance"
  | "language"
  | "email"
  | "subscription";

/** One section of the profile. */
export type ProfileSection = {
  /** The identifier of the section. */
  id: ProfileSectionId;
  /** The route the section opens. */
  href: string;
  /** The label of the section. */
  labelKey: TranslationKey;
};

/**
 * The sections of the profile, in the order they are rendered.
 *
 * The list is the single source of truth for both clients: the Web profile
 * and the Mobile profile render the same sections, so a feature never exists
 * on one platform and not on the other.
 */
export const PROFILE_SECTIONS: readonly ProfileSection[] = [
  { id: "personal", href: "/profile/personal", labelKey: "body.title" },
  // The inputs of the nutrition target: a user who finished the onboarding
  // edits them here, and the target follows.
  { id: "body", href: "/profile/body", labelKey: "settings.body.title" },
  { id: "goals", href: "/profile/goals", labelKey: "settings.goals.title" },
  {
    id: "preferences",
    href: "/profile/preferences",
    labelKey: "settings.preferences.title",
  },
  {
    id: "notifications",
    href: "/profile/notifications",
    labelKey: "settings.notifications.title",
  },
  { id: "privacy", href: "/profile/privacy", labelKey: "settings.privacy.title" },
  {
    id: "integrations",
    href: "/profile/integrations",
    labelKey: "settings.integrations.title",
  },
  {
    id: "appearance",
    href: "/profile/appearance",
    labelKey: "settings.appearance",
  },
  { id: "language", href: "/profile/language", labelKey: "settings.language" },
  { id: "email", href: "/profile/email", labelKey: "settings.email.title" },
  {
    id: "subscription",
    href: "/profile/subscription",
    labelKey: "subscription.title",
  },
] as const;

/**
 * The categories of the notifications.
 *
 * AIVO has no push infrastructure yet, so only the weekly report — which is
 * delivered by email — can really be switched on and off. The other
 * categories are listed so the user knows they exist, and they are marked as
 * unavailable instead of pretending to be a switch that does nothing.
 */
export type NotificationCategoryId =
  | "missions"
  | "workout"
  | "nutrition"
  | "streak"
  | "weeklyReport";

/** One category of the notifications. */
export type NotificationCategory = {
  /** The identifier of the category. */
  id: NotificationCategoryId;
  /** The label of the category. */
  labelKey: TranslationKey;
  /** The explanation of the category. */
  descriptionKey: TranslationKey;
  /** True when AIVO can deliver this notification today. */
  available: boolean;
};

/** The categories of the notifications, in the order they are rendered. */
export const NOTIFICATION_CATEGORIES: readonly NotificationCategory[] = [
  {
    id: "missions",
    labelKey: "settings.notifications.missions",
    descriptionKey: "settings.notifications.missionsDescription",
    available: false,
  },
  {
    id: "workout",
    labelKey: "settings.notifications.workout",
    descriptionKey: "settings.notifications.workoutDescription",
    available: false,
  },
  {
    id: "nutrition",
    labelKey: "settings.notifications.nutrition",
    descriptionKey: "settings.notifications.nutritionDescription",
    available: false,
  },
  {
    id: "streak",
    labelKey: "settings.notifications.streak",
    descriptionKey: "settings.notifications.streakDescription",
    available: false,
  },
  {
    id: "weeklyReport",
    labelKey: "settings.notifications.weeklyReport",
    descriptionKey: "settings.notifications.weeklyReportDescription",
    available: true,
  },
] as const;

/**
 * The categories of the sensitive data of AIVO.
 *
 * AIVO treats the health, the nutrition, the weight and the progress of a
 * user as sensitive data. The privacy screen names every category and says
 * where the user can see and change it, so nothing is stored that the user
 * cannot find.
 */
export type PrivacyDataCategoryId =
  | "body"
  | "nutrition"
  | "workouts"
  | "coach"
  | "reports";

/** One category of the sensitive data. */
export type PrivacyDataCategory = {
  /** The identifier of the category. */
  id: PrivacyDataCategoryId;
  /** The label of the category. */
  labelKey: TranslationKey;
  /** The explanation of the category. */
  descriptionKey: TranslationKey;
  /**
   * The route where the user can see and change the data of the category.
   *
   * A category without a route has no screen yet, so it is listed without a
   * link instead of linking to a page that does not exist.
   */
  href: string | null;
};

/** The categories of the sensitive data, in the order they are rendered. */
export const PRIVACY_DATA_CATEGORIES: readonly PrivacyDataCategory[] = [
  {
    id: "body",
    labelKey: "settings.privacy.body",
    descriptionKey: "settings.privacy.bodyDescription",
    href: "/profile/personal",
  },
  {
    id: "nutrition",
    labelKey: "settings.privacy.nutrition",
    descriptionKey: "settings.privacy.nutritionDescription",
    href: "/plan/nutrition/history",
  },
  {
    id: "workouts",
    labelKey: "settings.privacy.workouts",
    descriptionKey: "settings.privacy.workoutsDescription",
    href: "/coach/history",
  },
  {
    id: "coach",
    labelKey: "settings.privacy.coach",
    descriptionKey: "settings.privacy.coachDescription",
    href: "/coach/chat",
  },
  {
    id: "reports",
    labelKey: "settings.privacy.reports",
    descriptionKey: "settings.privacy.reportsDescription",
    href: "/progress/reports",
  },
] as const;

/**
 * The sign-in methods AIVO supports.
 *
 * The order is the order of the authentication specification: Google and
 * Facebook first, the email code last.
 */
export type SignInProviderId = "google" | "facebook" | "email";

/**
 * The label of a sign-in method.
 *
 * The label belongs to the integrations screen, so the dictionary of the
 * settings owns it.
 */
export function signInProviderLabelKey(
  provider: SignInProviderId,
): TranslationKey {
  switch (provider) {
    case "google":
      return "settings.integrations.providerGoogle";
    case "facebook":
      return "settings.integrations.providerFacebook";
    case "email":
      return "settings.integrations.providerEmail";
  }
}
