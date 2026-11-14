import { useMemo, useState } from "react";

import AppTabs from "@/components/app-tabs";
import { TabBarContext } from "@/features/navigation/tab-bar-context";
import { createTabBarVisibilityController } from "@/features/navigation/tab-bar-visibility";

/**
 * The signed-in area of the app.
 *
 * `AppTabs` resolves to the native tab bar on iOS and Android and to the
 * Expo Router web tabs on web.
 *
 * The layout also owns the visibility of the bar. A screen that fills the
 * screen, such as the session of the coach, hides the bar while it is on
 * top, because on iOS 26 the bar floats over the content.
 */
export default function TabsLayout() {
  const [isTabBarHidden, setIsTabBarHidden] = useState(false);

  const control = useMemo(
    () => createTabBarVisibilityController(setIsTabBarHidden),
    [],
  );

  return (
    <TabBarContext value={control}>
      <AppTabs hidden={isTabBarHidden} />
    </TabBarContext>
  );
}
