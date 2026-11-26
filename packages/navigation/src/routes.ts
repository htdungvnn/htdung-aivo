/**
 * The route tree of AIVO.
 *
 * The tree is data, so the two clients can resolve a route, build a deep link
 * and check whether a destination is implemented without each of them keeping
 * its own table.
 *
 * The tree is the route tree of the navigation specification. A route whose
 * feature is not implemented yet stays in the tree: it answers with the
 * placeholder screen rather than with a 404, so a link never leads nowhere.
 */

import type { PrimaryDestination } from "@aivo/types";

/**
 * One route of the tree.
 *
 * A route is a pattern with named parameters, written with a colon, exactly
 * like the router of each client writes it.
 */
export type NavigationRoute = {
  /** The pattern of the route, for example `/plan/workout/:workoutId`. */
  pattern: string;
  /** The destination the route belongs to. */
  destination: PrimaryDestination;
  /** True when the feature behind the route is not implemented yet. */
  placeholder: boolean;
};

/**
 * The routes of the app, in the order of the tree.
 *
 * The order matters: the first route that matches a path wins, so the more
 * specific routes come before the more general ones.
 */
export const NAVIGATION_ROUTES: readonly NavigationRoute[] = [
  // Home.
  { pattern: "/home", destination: "home", placeholder: false },
  { pattern: "/home/missions", destination: "home", placeholder: false },
  { pattern: "/home/streak", destination: "home", placeholder: false },

  // Plan.
  { pattern: "/plan", destination: "plan", placeholder: false },
  { pattern: "/plan/today", destination: "plan", placeholder: false },
  { pattern: "/plan/calendar", destination: "plan", placeholder: false },
  { pattern: "/plan/schedule/preferences", destination: "plan", placeholder: false },
  { pattern: "/plan/workout", destination: "plan", placeholder: true },
  // Before `:workoutId`, so "history" is never read as the id of a workout.
  { pattern: "/plan/workout/history", destination: "plan", placeholder: false },
  { pattern: "/plan/workout/:workoutId", destination: "plan", placeholder: true },
  {
    pattern: "/plan/workout/:workoutId/start",
    destination: "plan",
    placeholder: true,
  },
  {
    pattern: "/plan/workout/session/:sessionId",
    destination: "plan",
    placeholder: false,
  },
  { pattern: "/plan/nutrition", destination: "plan", placeholder: false },
  { pattern: "/plan/nutrition/today", destination: "plan", placeholder: true },
  { pattern: "/plan/nutrition/meals", destination: "plan", placeholder: true },
  {
    pattern: "/plan/nutrition/meal-plan",
    destination: "plan",
    placeholder: false,
  },
  { pattern: "/plan/nutrition/log", destination: "plan", placeholder: false },
  { pattern: "/plan/nutrition/history", destination: "plan", placeholder: false },
  { pattern: "/plan/nutrition/capture", destination: "plan", placeholder: true },
  { pattern: "/plan/missions", destination: "home", placeholder: false },
  { pattern: "/plan/week", destination: "plan", placeholder: false },

  // Coach.
  { pattern: "/coach", destination: "coach", placeholder: false },
  { pattern: "/coach/chat", destination: "coach", placeholder: false },
  { pattern: "/coach/chat/new", destination: "coach", placeholder: false },
  {
    pattern: "/coach/chat/:conversationId",
    destination: "coach",
    placeholder: false,
  },
  { pattern: "/coach/history", destination: "coach", placeholder: false },
  // The guide of the camera: how the phone is placed and how the movement
  // looks, for every exercise the coach tracks.
  { pattern: "/coach/guide", destination: "coach", placeholder: false },
  // The analysis of the AI assistant. On mobile the Progress has no tab of
  // its own: its screens live here, and the `/progress` addresses redirect.
  { pattern: "/coach/analysis", destination: "coach", placeholder: false },
  {
    pattern: "/coach/analysis/:dimension",
    destination: "coach",
    placeholder: false,
  },
  { pattern: "/coach/reports", destination: "coach", placeholder: false },
  { pattern: "/coach/reports/preferences", destination: "coach", placeholder: false },
  {
    pattern: "/coach/reports/weekly/:reportId",
    destination: "coach",
    placeholder: false,
  },
  { pattern: "/coach/streak", destination: "coach", placeholder: false },

  // Meals.
  { pattern: "/meals", destination: "meals", placeholder: false },
  { pattern: "/meals/plan", destination: "meals", placeholder: false },

  // Progress.
  { pattern: "/progress", destination: "progress", placeholder: false },
  { pattern: "/progress/analysis", destination: "progress", placeholder: false },
  {
    pattern: "/progress/analysis/:dimension",
    destination: "progress",
    placeholder: false,
  },
  // The goals, the achievements and the records were placeholders. Both
  // clients now redirect them (to the goals of the profile, the streak and
  // the analysis), so the addresses still resolve and never show "coming
  // soon".
  { pattern: "/progress/goals", destination: "progress", placeholder: false },
  { pattern: "/progress/streak", destination: "progress", placeholder: false },
  { pattern: "/progress/achievements", destination: "progress", placeholder: false },
  { pattern: "/progress/records", destination: "progress", placeholder: false },
  { pattern: "/progress/reports", destination: "progress", placeholder: false },
  { pattern: "/progress/reports/preferences", destination: "progress", placeholder: false },
  {
    pattern: "/progress/reports/weekly/:reportId",
    destination: "progress",
    placeholder: false,
  },

  // Profile.
  { pattern: "/profile", destination: "profile", placeholder: false },
  { pattern: "/profile/personal", destination: "profile", placeholder: false },
  { pattern: "/profile/body", destination: "profile", placeholder: false },
  { pattern: "/profile/goals", destination: "profile", placeholder: false },
  { pattern: "/profile/preferences", destination: "profile", placeholder: false },
  { pattern: "/profile/integrations", destination: "profile", placeholder: false },
  { pattern: "/profile/notifications", destination: "profile", placeholder: false },
  {
    pattern: "/profile/notifications/report",
    destination: "profile",
    placeholder: false,
  },
  { pattern: "/profile/appearance", destination: "profile", placeholder: false },
  { pattern: "/profile/language", destination: "profile", placeholder: false },
  { pattern: "/profile/email", destination: "profile", placeholder: false },
  { pattern: "/profile/privacy", destination: "profile", placeholder: false },
  { pattern: "/profile/support", destination: "profile", placeholder: true },
  { pattern: "/profile/subscription", destination: "profile", placeholder: false },
  // The plan of the user and the program of the invitation live together, the
  // way the design of the referral puts them.
  { pattern: "/profile/referral", destination: "profile", placeholder: false },

  // The information of the user.
  //
  // The page holds everything about the body and the health of the user. It
  // opens from the button at the top right of every page that carries a row
  // of tabs, so it belongs to no single destination: the destination of the
  // route is the profile, because the data it shows is the data of the
  // profile.
  { pattern: "/user-info", destination: "profile", placeholder: false },
] as const;

/**
 * The result of resolving a path against the tree.
 */
export type ResolvedRoute = {
  /** The route that matched. */
  route: NavigationRoute;
  /** The values of the named parameters of the route. */
  params: Record<string, string>;
};

/**
 * Match a path against a single pattern.
 *
 * The matcher understands the `:name` parameter of the router. A parameter
 * matches exactly one segment, so `/plan/workout/abc` never matches
 * `/plan/workout/:workoutId/start`.
 */
export function matchRoute(
  pattern: string,
  pathname: string,
): Record<string, string> | null {
  const patternSegments = pattern.split("/").filter((segment) => segment.length > 0);
  const pathSegments = pathname.split("/").filter((segment) => segment.length > 0);

  if (patternSegments.length !== pathSegments.length) {
    return null;
  }

  const params: Record<string, string> = {};

  for (let index = 0; index < patternSegments.length; index += 1) {
    const patternSegment = patternSegments[index] ?? "";
    const pathSegment = pathSegments[index] ?? "";

    if (patternSegment.startsWith(":")) {
      params[patternSegment.slice(1)] = decodeURIComponent(pathSegment);

      continue;
    }

    if (patternSegment !== pathSegment) {
      return null;
    }
  }

  return params;
}

/**
 * Resolve a path against the route tree.
 *
 * The first route that matches wins, so a specific route placed before a
 * general one is found first.
 *
 * @param pathname The path of the current route.
 */
export function resolveNavigationRoute(
  pathname: string | null | undefined,
): ResolvedRoute | null {
  if (!pathname) {
    return null;
  }

  const path = pathname.split(/[?#]/)[0] ?? "";

  for (const route of NAVIGATION_ROUTES) {
    const params = matchRoute(route.pattern, path);

    if (params) {
      return { route, params };
    }
  }

  return null;
}

/**
 * Build a path from a pattern and its parameters.
 *
 * The builder is the counterpart of the matcher, so a deep link is built the
 * same way on both platforms.
 *
 * @param pattern The pattern of the route.
 * @param params The values of the named parameters.
 */
export function buildNavigationPath(
  pattern: string,
  params: Record<string, string | number> = {},
): string {
  return pattern
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) {
        const name = segment.slice(1);
        const value = params[name];

        return value === undefined ? segment : encodeURIComponent(String(value));
      }

      return segment;
    })
    .join("/");
}

/**
 * The paths that are reachable but not implemented yet.
 *
 * The list drives the placeholder screen: it explains what will live at the
 * route instead of showing a blank page.
 */
export function placeholderRoutes(): readonly NavigationRoute[] {
  return NAVIGATION_ROUTES.filter((route) => route.placeholder);
}
