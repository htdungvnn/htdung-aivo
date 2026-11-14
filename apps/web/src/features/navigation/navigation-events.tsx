"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { usePathname } from "next/navigation";

import {
  buildNavigationEvent,
  resolveDestination,
  resolveSurface,
} from "@aivo/navigation";
import type {
  NavigationEvent,
  NavigationEventName,
  NavigationEventPayload,
  PrimaryDestination,
} from "@aivo/types";

/**
 * The navigation events of the web app.
 *
 * The provider collects the events of the navigation and hands them to the
 * sink. The events carry no health value: the builder in `@aivo/navigation`
 * drops every property that is not a navigation concern.
 */
type NavigationContextValue = {
  /** Report a navigation event. */
  track: (
    name: NavigationEventName,
    payload?: NavigationEventPayload,
  ) => void;
  /** The destination of the current route. */
  destination: PrimaryDestination | null;
  /** The surface the navigation is rendered on. */
  surface: ReturnType<typeof resolveSurface>;
};

const NavigationContext = createContext<NavigationContextValue | null>(null);

/**
 * The sink the navigation events are handed to.
 *
 * The default sink does nothing. The app installs a real sink when the
 * analytics of the product are connected, so the navigation never depends on
 * a third-party script.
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
 * Provide the navigation events to the app.
 *
 * The provider is a client component, so the layout can stay a server
 * component.
 */
export function NavigationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const track = useCallback(
    (
      name: NavigationEventName,
      payload: NavigationEventPayload = {},
    ) => {
      if (!sink) {
        return;
      }

      sink(buildNavigationEvent(name, payload));
    },
    [],
  );

  const value = useMemo<NavigationContextValue>(
    () => ({
      track,
      destination: resolveDestination(pathname),
      surface: resolveSurface(
        typeof window === "undefined" ? 0 : window.innerWidth,
      ),
    }),
    [pathname, track],
  );

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

/**
 * The navigation events of the web app.
 *
 * The hook reads the provider. Outside of the provider the events are
 * dropped, so a component that is rendered on its own never breaks.
 */
export function useNavigationEvents(): NavigationContextValue {
  const context = useContext(NavigationContext);

  if (context === null) {
    return {
      track: () => undefined,
      destination: null,
      surface: "sidebar",
    };
  }

  return context;
}
