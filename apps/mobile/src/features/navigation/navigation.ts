/**
 * The navigation of the mobile app.
 *
 * The module holds the pieces of the navigation that are specific to the
 * platform: the icons of the destinations, the deep links of the app and the
 * mapping between a deep link and the screen it opens.
 *
 * The information architecture itself lives in `@aivo/navigation`, so the
 * Mobile app and the Web app render the same destinations.
 */

import { Feather } from "@expo/vector-icons";

import { DESTINATION_METADATA } from "@aivo/navigation";
import type { PrimaryDestination } from "@aivo/types";

/**
 * The name of the icon of each destination in the Feather set.
 *
 * The Coach destination uses the AIVO mark instead of a glyph, so it has no
 * name here.
 */
export const DESTINATION_ICON_NAMES: Record<
  Exclude<PrimaryDestination, "coach">,
  keyof typeof Feather.glyphMap
> = {
  home: "home",
  plan: "calendar",
  meals: "coffee",
  progress: "bar-chart-2",
  profile: "user",
};

/**
 * The size of a tab icon.
 *
 * The size follows the platform guidelines of a tab bar and keeps the touch
 * target of the tab above the minimum of 44 × 44 pixels.
 */
export const TAB_ICON_SIZE = 24;

/**
 * The AIVO mark, drawn as a template image.
 *
 * The mark is the icon of the Coach destination: the coach is the face of the
 * product, so it carries the brand instead of a generic robot glyph.
 */
export const AIVO_MARK = require("@/assets/images/tabIcons/aivo-mark.png");

/**
 * The icon of a destination.
 *
 * The function returns the name of the Feather icon, or `null` for the Coach
 * destination, which uses the AIVO mark.
 *
 * @param destination The destination the icon belongs to.
 */
export function destinationIconName(
  destination: PrimaryDestination,
): keyof typeof Feather.glyphMap | null {
  if (DESTINATION_METADATA[destination].usesBrandMark) {
    return null;
  }

  return DESTINATION_ICON_NAMES[destination as Exclude<PrimaryDestination, "coach">];
}
