import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { PrimaryDestination } from "@aivo/types";

/**
 * The icons of the tab bar of the Mobile app.
 *
 * The bar used to carry four PNG icons, so the navigation of the app was
 * drawn differently from the navigation of the Web app, and the icons were
 * never tinted by the theme.
 *
 * The native tab bar takes the name of a symbol instead of an image: an SF
 * Symbol on iOS and a Material Symbol on Android. Both are vector, both
 * follow the tint of the bar, and neither needs a file in the bundle.
 *
 * The symbols are chosen to match the Lucide icons of the Web app, so the
 * two clients draw the same destination the same way.
 *
 * A destination uses a filled symbol when the platform has one for it. The
 * calendar and the chart have no filled Material variant, so they keep the
 * same symbol and the state is carried by the tint of the bar.
 */

/** The symbol of a destination, in the two states of the tab bar. */
export type TabIcon = {
  /** The SF Symbol of the destination, on iOS. */
  sf: { default: SFSymbol; selected: SFSymbol };
  /** The Material Symbol of the destination, on Android. */
  md: { default: AndroidSymbol; selected: AndroidSymbol };
};

/**
 * The symbol of every destination but the coach.
 *
 * The coach is missing on purpose: it carries the AIVO mark instead of a
 * generic robot glyph, because the coach is the face of the product.
 *
 * The values are declared with `as const`, so the compiler checks every
 * symbol name against the catalogue of the platform and a typo never
 * reaches a device.
 */
export const TAB_ICONS = {
  home: {
    sf: { default: "house", selected: "house.fill" },
    md: { default: "home", selected: "home_filled" },
  },
  plan: {
    sf: { default: "calendar", selected: "calendar" },
    md: { default: "calendar_month", selected: "calendar_month" },
  },
  meals: {
    sf: { default: "fork.knife", selected: "fork.knife" },
    md: { default: "restaurant", selected: "restaurant" },
  },
  // The fifth tab is labelled "Cài đặt", so it draws a gear. The Progress has
  // no tab of its own on mobile: it is the analysis of the AI assistant.
  profile: {
    sf: { default: "gearshape", selected: "gearshape.fill" },
    md: { default: "settings", selected: "settings" },
  },
} as const satisfies Record<
  Exclude<PrimaryDestination, "coach" | "progress">,
  TabIcon
>;
