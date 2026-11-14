/**
 * The visibility of the native tab bar.
 *
 * The tab bar of the signed-in area floats over the content on iOS 26, so a
 * screen that fills the screen has to hide it. The session of the coach is
 * such a screen: the camera is the whole screen and the button that starts
 * the tracking would sit under the bar.
 *
 * The context is provided by the tab layout, because the `hidden` prop of
 * `NativeTabs` lives there, and it is used by the screens that need the bar
 * out of the way.
 */

import { createContext, useContext } from "react";

import type { TabBarVisibilityController } from "./tab-bar-visibility";

/**
 * The context that carries the control of the tab bar.
 *
 * The control is optional, so a screen that is rendered outside the tab area
 * does not crash: it simply has no tab bar to hide.
 */
export const TabBarContext = createContext<TabBarVisibilityController | null>(
  null,
);

/**
 * The control of the tab bar of the signed-in area.
 *
 * The hook returns `null` when the screen is not rendered inside the tab
 * area, so the caller can decide what to do without a try and a catch.
 */
export function useTabBarControl(): TabBarVisibilityController | null {
  return useContext(TabBarContext);
}
