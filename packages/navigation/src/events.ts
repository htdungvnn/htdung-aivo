/**
 * The navigation events of AIVO.
 *
 * The events describe where the user went, never what their data is. A
 * weight, a calorie, a score or a streak never travels with a navigation
 * event, so the builder drops every key that is not a navigation concern.
 */

import type {
  NavigationEvent,
  NavigationEventName,
  NavigationEventPayload,
  PrimaryDestination,
  QuickActionId,
} from "@aivo/types";

/**
 * The keys a navigation event may carry.
 *
 * The list is closed. A caller cannot add a key, so a health value can never
 * reach the analytics by accident.
 */
const ALLOWED_KEYS = [
  "destination",
  "route",
  "surface",
  "source",
  "action",
] as const;

/**
 * The destinations a navigation event may name.
 */
const DESTINATIONS: readonly PrimaryDestination[] = [
  "home",
  "plan",
  "coach",
  "progress",
  "profile",
] as const;

/**
 * The quick actions a navigation event may name.
 */
const ACTIONS: readonly QuickActionId[] = [
  "start_workout",
  "log_food",
  "capture_food",
  "log_weight",
  "ask_aivo",
] as const;

/**
 * The sources a navigation event may name.
 *
 * The source describes *where the navigation was started from*: a tab, a
 * link, a notification or a deep link. It is a navigation concern, not a
 * health value.
 */
const SOURCES: readonly string[] = [
  "bottom_navigation",
  "sidebar",
  "rail",
  "link",
  "notification",
  "deep_link",
  "quick_actions",
  "context",
] as const;

/**
 * Narrow an unknown value to a destination.
 */
function toDestination(value: unknown): PrimaryDestination | undefined {
  return DESTINATIONS.includes(value as PrimaryDestination)
    ? (value as PrimaryDestination)
    : undefined;
}

/**
 * Narrow an unknown value to a quick action.
 */
function toAction(value: unknown): QuickActionId | undefined {
  return ACTIONS.includes(value as QuickActionId)
    ? (value as QuickActionId)
    : undefined;
}

/**
 * Narrow an unknown value to a source.
 */
function toSource(value: unknown): string | undefined {
  return typeof value === "string" && SOURCES.includes(value) ? value : undefined;
}

/**
 * Narrow an unknown value to a route.
 *
 * A route is a path inside the app. A value that does not look like a path is
 * dropped, so a free text value never travels with an event.
 */
function toRoute(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  return value.startsWith("/") ? value : undefined;
}

/**
 * Build a navigation event.
 *
 * The builder keeps only the keys of §22 of the navigation specification and
 * only the values that belong to them. Everything else is dropped, so a
 * careless caller cannot leak a health value into the analytics.
 *
 * @param name The name of the event.
 * @param payload The raw payload of the event.
 */
export function buildNavigationEvent(
  name: NavigationEventName,
  payload: Record<string, unknown> = {},
): NavigationEvent {
  const properties: NavigationEventPayload = {};

  for (const key of ALLOWED_KEYS) {
    const value = payload[key];

    switch (key) {
      case "destination": {
        const destination = toDestination(value);

        if (destination) {
          properties.destination = destination;
        }

        break;
      }
      case "action": {
        const action = toAction(value);

        if (action) {
          properties.action = action;
        }

        break;
      }
      case "route": {
        const route = toRoute(value);

        if (route) {
          properties.route = route;
        }

        break;
      }
      case "source": {
        const source = toSource(value);

        if (source) {
          properties.source = source;
        }

        break;
      }
      case "surface": {
        if (value === "bottom" || value === "rail" || value === "sidebar") {
          properties.surface = value;
        }

        break;
      }
    }
  }

  return { name, properties };
}
