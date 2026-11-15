import { Image } from "expo-image";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, Keyframe } from "react-native-reanimated";

import { useTheme } from "@/hooks/use-theme";

const DURATION = 600;

/**
 * The mark of AIVO.
 *
 * The mark is the logo of the product: it opens the home screen, where it
 * welcomes the user. The mark grows out of the canvas and settles, so the
 * screen reads as an arrival and not as a loading state.
 *
 * The app does not paint the mark over the whole screen while it loads. The
 * native splash screen already carries it, and a second overlay only delayed
 * the first frame of the interface.
 */
export function AnimatedIcon() {
  const colors = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        imageContainer: {
          justifyContent: "center",
          alignItems: "center",
        },
        background: {
          borderRadius: 40,
          width: 128,
          height: 128,
          position: "absolute",
        },
      }),
    [],
  );

  return (
    <View style={styles.imageContainer}>
      <Animated.View
        entering={logoKeyframe.duration(DURATION)}
        style={[styles.background, { backgroundColor: colors.brandDeep }]}
      >
        <Image
          style={{ width: 76, height: 61 }}
          source={require("@/assets/images/brand-mark-mint.png")}
        />
      </Animated.View>
    </View>
  );
}

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});
