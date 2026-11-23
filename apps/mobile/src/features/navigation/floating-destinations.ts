/**
 * The destinations of the floating navigation of the Mobile app.
 *
 * The floating bar carries the five destinations of the app. The data lives
 * here, apart from the component, so a test can read the destinations of the
 * bar without rendering anything and the bar itself stays a renderer.
 *
 * The Coach destination carries the mark of AIVO instead of a glyph, because
 * the coach is the face of the product.
 */

import type { Ionicons } from "@expo/vector-icons";
import type { TranslationKey } from "@aivo/i18n";

import type { PrimaryDestination } from "@aivo/types";

/**
 * The route of a destination of the floating bar.
 *
 * The five routes are written out, so the compiler checks every one of them
 * against the routes of the app and a renamed route never reaches a device.
 */
export type FloatingRoute =
  "/home" | "/plan" | "/coach" | "/meals" | "/profile";

/** One destination of the floating bar. */
export type FloatingDestination = {
  /** The id of the destination. */
  id: PrimaryDestination;
  /** The icon of the destination, unless it carries the mark. */
  icon: keyof typeof Ionicons.glyphMap | null;
  /** The key of the label of the destination. */
  labelKey: TranslationKey;
  /** The route of the destination. */
  href: FloatingRoute;
  /** The test id of the destination. */
  testID: string;
};

/**
 * The destinations of the floating bar, in the order they are rendered.
 *
 * The order is the one of the native tab bar, so the two never disagree
 * about where a destination sits.
 */
export const FLOATING_DESTINATIONS: readonly FloatingDestination[] = [
  {
    id: "home",
    icon: "home-outline",
    labelKey: "navigation.home",
    href: "/home",
    testID: "floating-tab-home",
  },
  {
    id: "plan",
    icon: "calendar-outline",
    labelKey: "navigation.plan",
    href: "/plan",
    testID: "floating-tab-plan",
  },
  {
    id: "coach",
    icon: null,
    labelKey: "navigation.coach",
    href: "/coach",
    testID: "floating-tab-coach",
  },
  {
    id: "meals",
    icon: "restaurant-outline",
    labelKey: "navigation.meals",
    href: "/meals",
    testID: "floating-tab-meals",
  },
  {
    id: "profile",
    icon: "settings-outline",
    labelKey: "navigation.profile",
    href: "/profile",
    testID: "floating-tab-profile",
  },
];
