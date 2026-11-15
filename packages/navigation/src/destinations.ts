/**
 * The primary destinations of AIVO.
 *
 * The navigation is organized around user intent, not around features. Six
 * destinations answer the six questions a user actually has, and every
 * feature lives underneath one of them.
 *
 * This module is the single source of that truth for both clients: the Web
 * app and the Mobile app render the same destinations, in the same order,
 * with the same labels and the same icons.
 */

import type {
  NavigationSurface,
  PrimaryDestination,
} from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

/**
 * The primary destinations, in the order they are presented.
 *
 * The order is deliberate: it follows the day of a user. Home says what
 * matters today, Plan says what to do, Coach says why, Meals says what to
 * eat, Progress says whether it worked and Profile says how the app is
 * configured.
 */
export const PRIMARY_DESTINATIONS: readonly PrimaryDestination[] = [
  "home",
  "plan",
  "coach",
  "meals",
  "progress",
  "profile",
] as const;

/**
 * The icon of a destination.
 *
 * The icons are named per platform, because the two clients use different
 * icon sets. The Coach destination uses the AIVO mark instead of a generic
 * robot glyph, which is why it has no name in the Web set: the mark is drawn
 * by the brand component of each client.
 */
export type DestinationIcon = {
  /** The name of the icon in the Web icon set. */
  web: string;
  /** The name of the icon in the Mobile icon set. */
  mobile: string;
};

/**
 * Everything the clients need to render a destination.
 */
export type DestinationMetadata = {
  /** The identifier of the destination. */
  id: PrimaryDestination;
  /** The key of the label of the destination. */
  labelKey: TranslationKey;
  /** The key of the question the destination answers. */
  questionKey: TranslationKey;
  /** The icon of the destination. */
  icon: DestinationIcon;
  /** The route of the destination. */
  href: string;
  /** True when the destination uses the AIVO mark instead of an icon. */
  usesBrandMark: boolean;
};

/**
 * The metadata of the five destinations.
 *
 * The labels and the questions live in `@aivo/i18n`; the keys are declared
 * here so that both clients read the same copy.
 */
export const DESTINATION_METADATA: Record<
  PrimaryDestination,
  DestinationMetadata
> = {
  home: {
    id: "home",
    labelKey: "navigation.home",
    questionKey: "navigation.question.home",
    icon: { web: "house", mobile: "home" },
    href: "/home",
    usesBrandMark: false,
  },
  plan: {
    id: "plan",
    labelKey: "navigation.plan",
    questionKey: "navigation.question.plan",
    icon: { web: "calendar-days", mobile: "calendar" },
    href: "/plan",
    usesBrandMark: false,
  },
  coach: {
    id: "coach",
    labelKey: "navigation.coach",
    questionKey: "navigation.question.coach",
    icon: { web: "sparkles", mobile: "zap" },
    href: "/coach",
    usesBrandMark: true,
  },
  meals: {
    id: "meals",
    labelKey: "navigation.meals",
    questionKey: "navigation.question.meals",
    icon: { web: "utensils-crossed", mobile: "restaurant" },
    href: "/meals",
    usesBrandMark: false,
  },
  progress: {
    id: "progress",
    labelKey: "navigation.progress",
    questionKey: "navigation.question.progress",
    icon: { web: "chart-no-axes-combined", mobile: "bar-chart-2" },
    href: "/progress",
    usesBrandMark: false,
  },
  profile: {
    id: "profile",
    labelKey: "navigation.profile",
    questionKey: "navigation.question.profile",
    icon: { web: "user-round", mobile: "user" },
    href: "/profile",
    usesBrandMark: false,
  },
};

/**
 * The width below which the navigation is a bottom bar.
 */
export const BOTTOM_NAVIGATION_MAX_WIDTH = 768;

/**
 * The width below which the navigation is a rail.
 */
export const RAIL_NAVIGATION_MAX_WIDTH = 1024;

/**
 * Resolve the surface the navigation is rendered on.
 *
 * The breakpoints live here rather than in a media query, so the Web and the
 * Mobile client agree on the surface and the information architecture stays
 * equivalent across the platforms.
 *
 * @param width The width of the viewport, in pixels.
 */
export function resolveSurface(width: number): NavigationSurface {
  if (width < BOTTOM_NAVIGATION_MAX_WIDTH) {
    return "bottom";
  }

  if (width < RAIL_NAVIGATION_MAX_WIDTH) {
    return "rail";
  }

  return "sidebar";
}

/**
 * The prefix that owns each destination.
 *
 * The prefix is the first segment of the route, so the ownership of a nested
 * screen follows its parent without a table of every screen.
 */
const DESTINATION_PREFIXES: Record<PrimaryDestination, string> = {
  home: "home",
  plan: "plan",
  coach: "coach",
  meals: "meals",
  progress: "progress",
  profile: "profile",
};

/**
 * Resolve the destination that owns a path.
 *
 * The function accepts a full path, with or without a trailing slash, and
 * ignores the query and the hash, so it can be called with whatever the
 * router hands over.
 *
 * @param pathname The path of the current route.
 */
export function resolveDestination(
  pathname: string | null | undefined,
): PrimaryDestination | null {
  if (!pathname) {
    return null;
  }

  const path = pathname.split(/[?#]/)[0] ?? "";
  const segments = path.split("/").filter((segment) => segment.length > 0);
  const first = segments[0];

  if (!first) {
    return null;
  }

  for (const destination of PRIMARY_DESTINATIONS) {
    if (DESTINATION_PREFIXES[destination] === first) {
      return destination;
    }
  }

  return null;
}

/**
 * Resolve the destination that owns a path, falling back to Home.
 *
 * The fallback is used by the screens that are reachable from more than one
 * destination, so a user always lands somewhere sensible.
 *
 * @param pathname The path of the current route.
 */
export function resolveDestinationOrHome(
  pathname: string | null | undefined,
): PrimaryDestination {
  return resolveDestination(pathname) ?? "home";
}
