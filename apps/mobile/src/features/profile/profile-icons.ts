import type { Ionicons } from "@expo/vector-icons";
import type { ProfileSectionId } from "@aivo/settings-content";

/**
 * The icon of every section of the profile.
 *
 * The catalog of the sections is shared with the Web app, so the icons live
 * here: the glyphs are the Ionicons set of the Mobile app, and the Web app
 * draws its own.
 */
export const PROFILE_ICONS: Record<
  ProfileSectionId,
  keyof typeof Ionicons.glyphMap
> = {
  personal: "body-outline",
  body: "fitness-outline",
  goals: "flag-outline",
  preferences: "restaurant-outline",
  notifications: "notifications-outline",
  privacy: "shield-checkmark-outline",
  integrations: "link-outline",
  appearance: "contrast-outline",
  language: "language-outline",
  email: "mail-outline",
  subscription: "diamond-outline",
};
