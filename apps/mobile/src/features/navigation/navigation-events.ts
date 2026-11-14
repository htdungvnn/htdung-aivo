/**
 * The navigation events of the mobile app.
 *
 * The app reports where the user went, never what their data is. A weight, a
 * calorie, a score or a streak never travels with a navigation event, so the
 * builder in `@aivo/navigation` drops every property that is not a
 * navigation concern.
 */

import {
  buildNavigationEvent,
  resolveDestination,
  resolveSurface,
} from "@aivo/navigation";
import type {
  NavigationEvent,
  NavigationEventName,
  NavigationEventPayload,
} from "@aivo/types";

import { usePathname } from "expo-router";
import { useWindowDimensions } from "react-native";

/**
 * The sink the navigation events are handed to.
 *
 * The default sink does nothing. The app installs a real sink when the
 * analytics of the product are connected, so the navigation never depends on
 * a third-party library.
 */
export type NavigationEventSink = (event: NavigationEvent) => void;

let sink: NavigationEventSink | null = null;

/**
 * Install the sink the navigation events are handed to.
 *
 * @param next The sink, or `null` to remove the current one.
 */
export function setNavigationEventSink(next: NavigationEventSink | null): void {
  sink = next;
}

/**
 * Report a navigation event.
 *
 * @param name The name of the event.
 * @param payload The raw payload of the event.
 */
export function trackNavigationEvent(
  name: NavigationEventName,
  payload: NavigationEventPayload = {},
): void {
  if (!sink) {
    return;
  }

  sink(buildNavigationEvent(name, payload));
}

/**
 * The state of the navigation of the app.
 *
 * The hook reads the current route and the size of the screen, so a screen
 * knows which destination is active and which surface the navigation is
 * rendered on.
 */
export function useNavigationState(): {
  /** The destination of the current route. */
  destination: ReturnType<typeof resolveDestination>;
  /** The surface the navigation is rendered on. */
  surface: ReturnType<typeof resolveSurface>;
} {
  const pathname = usePathname();
  const { width } = useWindowDimensions();

  return {
    destination: resolveDestination(pathname),
    surface: resolveSurface(width),
  };
}