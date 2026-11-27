import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

/**
 * The dot of the readiness of the coach.
 *
 * The dot of the design pulses, so the user sees that AIVO is measuring the
 * body and not waiting. The pulse runs on the UI thread, so it never stutters
 * with the list of the exercises, and it stops when the system asks for less
 * motion.
 */
export function ReadinessDot({
  color,
  testID,
}: {
  /** The color of the dot. */
  color: string;
  testID?: string;
}) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.set(
      withRepeat(
        withTiming(0.35, {
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          reduceMotion: ReduceMotion.System,
        }),
        -1,
        true,
      ),
    );
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      style={[styles.dot, { backgroundColor: color }, style]}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
