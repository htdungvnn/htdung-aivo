/**
 * The shared navigation of AIVO.
 *
 * The package holds the information architecture of the app: the five primary
 * destinations, the route tree, the quick actions and the navigation events.
 *
 * Everything here is pure. There is no React, no platform and no network
 * dependency, so the Web app and the Mobile app derive the same answer from
 * the same input and the information architecture stays equivalent across
 * the platforms.
 */

export {
  BOTTOM_NAVIGATION_MAX_WIDTH,
  DESTINATION_METADATA,
  PRIMARY_DESTINATIONS,
  RAIL_NAVIGATION_MAX_WIDTH,
  resolveDestination,
  resolveDestinationOrHome,
  resolveSurface,
  type DestinationIcon,
  type DestinationMetadata,
} from "./destinations";

export {
  NAVIGATION_ROUTES,
  buildNavigationPath,
  matchRoute,
  placeholderRoutes,
  resolveNavigationRoute,
  type NavigationRoute,
  type ResolvedRoute,
} from "./routes";

export { QUICK_ACTIONS, resolveQuickAction } from "./quick-actions";

export { buildNavigationEvent } from "./events";

export {
  AIVO_WEB_URL,
  REFERRAL_PARAM,
  inviteLink,
  shareLink,
  type ShareSource,
} from "./public-links";
