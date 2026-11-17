import { useEffect, type ReactNode } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useNavigation } from "expo-router";
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Spacing } from "@/constants/theme";
import { MOTION } from "@/features/navigation/motion";

/** The strong ease-out of the interface, for anything that enters. */
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * The entrance of a view, built once: a layout animation rebuilt on every
 * render would restart. The system setting for less motion skips it.
 */
const VIEW_ENTERING = FadeIn.duration(MOTION.viewFade)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);

/**
 * The view of a page with tabs.
 *
 * The caller keys it with the id of the view (`key={view}`), so a change of
 * tab mounts the new view and fades it in. Only the opacity moves: the
 * content never slides, because the two views are peers.
 */
export function ViewFade({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <Animated.View entering={VIEW_ENTERING} style={[styles.view, style]} testID={testID}>
      {children}
    </Animated.View>
  );
}

/**
 * A destination of the tab bar.
 *
 * The native tab bar switches instantly. The content of the destination
 * fades in when its tab gains focus, so the change reads as one gentle step
 * instead of a cut. Only the opacity moves, on the UI thread; the system
 * setting for less motion keeps the content still. The tab itself never
 * slides: the destinations are peers.
 */
export function FocusFade({ children }: { children: ReactNode }) {
  const navigation = useNavigation();
  const opacity = useSharedValue(1);

  useEffect(() => {
    // The page sits in the stack of its destination, and that stack is the
    // screen of the tab bar. Its `focus` fires when the tab is chosen, and
    // never when the user comes back from a page of the same stack, so a
    // back swipe never blanks the page. The first frame is already visible.
    const destination = navigation.getParent() ?? navigation;

    return destination.addListener("focus" as never, () => {
      opacity.set(0);
      opacity.set(
        withTiming(1, {
          duration: MOTION.focusFade,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.System,
        }),
      );
    });
  }, [navigation, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return <Animated.View style={[styles.fill, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  // The view sits in the content of a tab page, so it keeps the gap of the
  // page between its children.
  view: {
    gap: Spacing.four,
  },
});
