/**
 * The motion of the app.
 *
 * The values follow the `expo-animation` skill: an interface animation stays
 * under 300 ms, a page keeps the native push of the platform, and a switch
 * between peers (two tabs, two flows) fades instead of sliding, because a
 * slide implies a depth that is not there.
 *
 * The module is pure, so a test reads it without rendering anything.
 */
export const MOTION = {
  /** The fade of the content of a view when a tab of the page changes. */
  viewFade: 180,
  /** The fade of a destination when its tab of the bar gains focus. */
  focusFade: 180,
  /** The slide of the selected pill of the tabs of a page. */
  indicator: 250,
  /** The native fade between two peer screens, such as chat and analysis. */
  peerFade: 200,
} as const;

/** The options of the native stack this module builds. */
export type StackMotionOptions = {
  headerShown: false;
  animation: "default" | "fade";
  animationDuration?: number;
};

/**
 * The options of every stack of the app.
 *
 * A page deeper into a destination is pushed with the transition of the
 * platform, which keeps the interactive back gesture. A user who asks the
 * system for less motion gets a fade instead.
 */
export function stackScreenOptions(reducedMotion: boolean): StackMotionOptions {
  return {
    headerShown: false,
    animation: reducedMotion ? "fade" : "default",
  };
}

/**
 * The options of a switch between flows: the sign in, the onboarding and the
 * signed-in area replace each other, they are not deeper than each other.
 */
export function flowScreenOptions(): StackMotionOptions {
  return { headerShown: false, animation: "fade" };
}

/**
 * The options of a screen that is a peer of the previous one, such as the
 * analysis next to the chat of the assistant.
 */
export function peerScreenOptions(): StackMotionOptions {
  return {
    headerShown: false,
    animation: "fade",
    animationDuration: MOTION.peerFade,
  };
}
