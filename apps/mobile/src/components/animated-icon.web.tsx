import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import Animated, { Keyframe, Easing } from "react-native-reanimated";

const DURATION = 300;

/**
 * The mark of AIVO.
 *
 * The mark is the logo of the product: it opens the home screen, where it
 * welcomes the user. The app does not paint the mark over the whole screen
 * while it loads, because the native splash screen already carries it.
 */
export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View
        style={styles.background}
        entering={keyframe.duration(DURATION)}
      />

      <Animated.View
        style={styles.imageContainer}
        entering={logoKeyframe.duration(DURATION)}
      >
        <Image
          style={styles.image}
          source={require("@/assets/images/brand-mark-mint.png")}
        />
      </Animated.View>
    </View>
  );
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: 0 }],
  },
  60: {
    transform: [{ scale: 1.2 }],
    easing: Easing.elastic(1.2),
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(1.2),
  },
});

const logoKeyframe = new Keyframe({
  0: {
    opacity: 0,
  },
  60: {
    transform: [{ scale: 1.2 }],
    opacity: 0,
    easing: Easing.elastic(1.2),
  },
  100: {
    transform: [{ scale: 1 }],
    opacity: 1,
    easing: Easing.elastic(1.2),
  },
});

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  iconContainer: {
    justifyContent: "center",
    alignItems: "center",
    width: 128,
    height: 128,
  },
  image: {
    position: "absolute",
    width: 76,
    height: 61,
  },
  background: {
    width: 128,
    height: 128,
    position: "absolute",
    borderRadius: 40,
  },
});
