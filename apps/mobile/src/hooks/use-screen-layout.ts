import { useWindowDimensions } from "react-native";

import {
  resolveScreenLayout,
  type ScreenLayout,
} from "@/constants/screen-layout";

export type { ScreenLayout };

/**
 * The layout of the screen.
 *
 * The hook reads the width of the window, so the layout follows the device
 * and follows a rotation, and it never needs a device event. Every screen of
 * the app reads the layout from here, so a row never overflows and never has
 * to decide on its own.
 */
export function useScreenLayout(): ScreenLayout {
  const { width } = useWindowDimensions();

  return resolveScreenLayout(width);
}
