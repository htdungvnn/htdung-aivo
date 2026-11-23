import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  ReduceMotion,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { AIVO_MARK_PATH, AIVO_MARK_VIEW_BOX } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";
import { FLOATING_DESTINATIONS } from "@/features/navigation/floating-destinations";

/**
 * The delay before the bar hides itself.
 *
 * The bar hides when the screen is quiet: the user reads a plan or watches a
 * state, and the navigation is in the way. Three and a half seconds is long
 * enough to reach for it without thinking, and short enough to give the
 * content the whole screen.
 */
export const FLOATING_BAR_IDLE_DELAY = 3500;

/** The distance the bar travels when it hides, in points. */
const HIDDEN_OFFSET = 160;

/** The curve of the bar when it hides and when it comes back. */
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * The floating navigation of the Mobile app.
 *
 * The bar is a pill that floats above the content and hides itself when the
 * screen is quiet. A touch anywhere on the screen wakes it up and starts the
 * countdown again.
 *
 * The bar owns the destinations of the app, so the native bar of the tabs is
 * hidden and only one navigation is on the screen at a time. The native
 * navigator stays mounted, so every destination keeps its own stack and its
 * own state.
 *
 * The animation runs on the UI thread, so the bar never stutters, and it
 * respects the setting of the system for less motion.
 */
export function FloatingTabBar({
  hidden = false,
  registerWake,
}: {
  /** Hides the bar completely, for a screen that fills the screen. */
  hidden?: boolean;
  /**
   * Hands the wake function of the bar to the owner.
   *
   * The owner of the bar lives one level above the bar, so it can catch a
   * touch on the content of the screen and wake the bar up.
   */
  registerWake?: (wake: () => void) => () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const colors = useForestColors();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  const progress = useSharedValue(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * True while the bar is on the screen.
   *
   * The state lives on the JavaScript side as well as on the UI thread: the
   * pointer events of the bar are decided by React, not by the animation.
   */
  const [isVisible, setIsVisible] = useState(true);

  /**
   * The bar leaves the screen and comes back.
   *
   * The two states are the same value: one is the bar in place, the other is
   * the bar below the edge of the screen.
   */
  const animateTo = useCallback(
    (visible: boolean) => {
      progress.set(
        withTiming(visible ? 1 : 0, {
          duration: visible ? 240 : 320,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.System,
        }),
      );
    },
    [progress],
  );

  /**
   * Wake the bar up and start the countdown again.
   *
   * The countdown only runs while the bar is on the screen: a screen that
   * asks for the bar to be out of the way never gets it back by accident.
   */
  const wake = useCallback(() => {
    if (hidden) {
      return;
    }

    animateTo(true);

    if (timer.current) {
      clearTimeout(timer.current);
    }

    timer.current = setTimeout(() => {
      animateTo(false);
    }, FLOATING_BAR_IDLE_DELAY);
  }, [animateTo, hidden]);

  useEffect(() => {
    if (!registerWake) {
      return;
    }

    return registerWake(wake);
  }, [registerWake, wake]);

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  // The countdown starts as soon as the bar appears, so the navigation
  // leaves the screen when the user starts reading.
  useEffect(() => {
    wake();
  }, [wake]);

  // A new screen is a new moment: the bar comes back and starts counting
  // again, so the user always finds the navigation where they expect it.
  useEffect(() => {
    wake();
  }, [pathname, wake]);

  const barStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * HIDDEN_OFFSET }],
  }));

  /**
   * The bar stops catching touches once it is out of sight.
   *
   * An invisible bar that still catches touches steals the taps of the
   * content behind it and can navigate away without the user seeing why.
   * The animation runs on the UI thread, so the state comes back over
   * `runOnJS`.
   */
  useAnimatedReaction(
    () => progress.value > 0,
    (visible, previous) => {
      if (visible === previous) {
        return;
      }

      runOnJS(setIsVisible)(visible);
    },
    [setIsVisible],
  );

  return (
    <Animated.View
      pointerEvents={hidden || !isVisible ? "none" : "box-none"}
      style={[
        styles.root,
        { paddingBottom: insets.bottom + ForestSpacing.sm },
        barStyle,
      ]}
      testID="floating-tab-bar"
    >
      <View
        style={[
          styles.bar,
          { backgroundColor: colors.surfaceLow, borderColor: colors.line },
        ]}
      >
        {FLOATING_DESTINATIONS.map((destination) => {
          const isActive = pathname?.startsWith(destination.href) ?? false;

          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              key={destination.id}
              onPress={() => {
                wake();
                router.navigate(destination.href);
              }}
              style={styles.item}
              testID={destination.testID}
            >
              <View
                style={[
                  styles.indicator,
                  isActive
                    ? {
                        backgroundColor: `${colors.brandSurface}33`,
                        borderColor: `${colors.brandSurface}4D`,
                      }
                    : null,
                ]}
              >
                {destination.icon ? (
                  <Ionicons
                    color={isActive ? colors.brand : colors.muted}
                    name={destination.icon}
                    size={20}
                  />
                ) : (
                  <CoachMark active={isActive} />
                )}

                <AivoText
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: isActive ? colors.ink : colors.muted,
                      fontWeight: isActive ? "700" : "500",
                    },
                  ]}
                >
                  {t(destination.labelKey)}
                </AivoText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

/**
 * The mark of AIVO, drawn where the Coach destination sits.
 *
 * The geometry comes from `@aivo/theme`, so the floating bar and the native
 * tab bar draw the same shape and never drift apart.
 */
function CoachMark({ active }: { active: boolean }) {
  const colors = useForestColors();

  return (
    <View style={styles.mark}>
      <Svg height={20} viewBox={AIVO_MARK_VIEW_BOX} width={20}>
        <Path
          d={AIVO_MARK_PATH}
          fill={active ? colors.brand : colors.muted}
          fillRule="evenodd"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingHorizontal: ForestSpacing.lg,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    alignSelf: "stretch",
    borderRadius: 22,
    borderWidth: 1,
    paddingVertical: ForestSpacing.xs,
    paddingHorizontal: ForestSpacing.xs,
    gap: 2,
  },
  item: {
    flex: 1,
  },
  indicator: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: ForestSpacing.xs,
    paddingHorizontal: ForestSpacing.xs,
    borderRadius: ForestRadius.sm,
    borderWidth: 1,
    borderColor: "transparent",
  },
  mark: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    ...Typography.caption,
    fontSize: 12,
    lineHeight: 15,
  },
});
