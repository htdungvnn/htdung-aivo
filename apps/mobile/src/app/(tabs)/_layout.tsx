import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import AppTabs from "@/components/app-tabs";
import { FloatingTabBar } from "@/components/floating-tab-bar";
import { TabBarContext } from "@/features/navigation/tab-bar-context";
import { createTabBarVisibilityController } from "@/features/navigation/tab-bar-visibility";

/**
 * The signed-in area of the app.
 *
 * `AppTabs` resolves to the native tab bar on iOS and Android and to the
 * Expo Router web tabs on web.
 *
 * On the native platforms the navigation of the app is a floating pill that
 * hides itself when the screen is quiet, so the native bar stays mounted and
 * hidden: the navigator keeps a stack per destination, and the state of a
 * destination survives a switch to another one.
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

  /**
   * The wake function of the floating bar.
   *
   * The bar lives below the layout, so it hands its wake function up. The
   * layout calls it on every touch of the content, and the bar comes back
   * and starts counting down again.
   */
  const wakeRef = useRef<(() => void) | null>(null);

  const registerWake = useCallback((wake: () => void) => {
    wakeRef.current = wake;

    return () => {
      wakeRef.current = null;
    };
  }, []);

  /**
   * Wake the floating bar up.
   *
   * A touch on the content of the screen brings the navigation back, so the
   * user never has to guess where it went.
   */
  const wake = useCallback(() => {
    wakeRef.current?.();
  }, []);

  return (
    <TabBarContext value={control}>
      <View
        onTouchStart={wake}
        onTouchMove={wake}
        style={styles.root}
        testID="tabs-root"
      >
        <AppTabs />

        <FloatingTabBar hidden={isTabBarHidden} registerWake={registerWake} />
      </View>
    </TabBarContext>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
