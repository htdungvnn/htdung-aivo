import { useReducedMotion } from "react-native-reanimated";

import { stackScreenOptions, type StackMotionOptions } from "./motion";

/**
 * The options of a stack of the app, following the reduced-motion setting of
 * the system.
 */
export function useStackScreenOptions(): StackMotionOptions {
  return stackScreenOptions(useReducedMotion());
}
