/**
 * Shared navigation contracts for AIVO.
 *
 * The navigation is organized around user intent, not around features. These
 * types are the stable cross-application vocabulary of that intent: the five
 * primary destinations, the surface they are rendered on and the events the
 * navigation reports.
 *
 * The contracts carry no runtime value, because the shared contracts of AIVO
 * are types only. The runtime lives in `@aivo/navigation`.
 */

/**
 * The primary destinations of AIVO.
 *
 * The list is closed on purpose. A feature that does not represent a new
 * user intent is placed under one of these destinations instead of becoming
 * a seventh one.
 *
 * The meal plan is the sixth destination, because planning the meals of the
 * day is an intent of its own: the user does not look for it under the plan
 * of the day, they look for it to decide what they eat.
 */
export type PrimaryDestination =
  | "home"
  | "plan"
  | "coach"
  | "meals"
  | "progress"
  | "profile";

/**
 * The surface the primary navigation is rendered on.
 *
 * The surface follows the width of the viewport: a bottom bar on a phone, a
 * rail on a tablet and a sidebar on a desktop.
 */
export type NavigationSurface = "bottom" | "rail" | "sidebar";

/**
 * The events the navigation reports.
 *
 * The events describe *where* the user went, never *what* their data is.
 */
export type NavigationEventName =
  | "navigation_tab_opened"
  | "screen_viewed"
  | "quick_action_opened"
  | "quick_action_selected"
  | "deep_link_opened"
  | "navigation_back"
  | "coach_opened_from_context";

/**
 * The identifiers of the quick actions.
 *
 * The quick actions give fast access to the things a user does every day
 * without adding a navigation destination.
 */
export type QuickActionId =
  | "start_workout"
  | "log_food"
  | "capture_food"
  | "log_weight"
  | "ask_aivo";

/**
 * The payload of a navigation event.
 *
 * Every value is a navigation concern: a destination, a surface, a source or
 * a route. A health value never belongs here.
 */
export type NavigationEventPayload = {
  /** The destination the user went to. */
  destination?: PrimaryDestination;
  /** The route the user went to. */
  route?: string;
  /** The surface the navigation was rendered on. */
  surface?: NavigationSurface;
  /** Where the navigation was started from. */
  source?: string;
  /** The quick action the event belongs to. */
  action?: QuickActionId;
};

/**
 * A navigation event.
 *
 * The event is the only thing the navigation sends out. It never carries a
 * weight, a calorie, a score or any other health value.
 */
export type NavigationEvent = {
  /** The name of the event. */
  name: NavigationEventName;
  /** The properties of the event. */
  properties: NavigationEventPayload;
};

/**
 * One quick action.
 *
 * A quick action is a shortcut to a task, not a destination. It opens a sheet
 * or a screen that already exists.
 */
export type QuickAction = {
  /** The identifier of the action. */
  id: QuickActionId;
  /** The route the action leads to. */
  href: string;
  /** The destination the action belongs to. */
  destination: PrimaryDestination;
};
