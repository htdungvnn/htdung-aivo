import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View, type LayoutRectangle } from "react-native";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { MOTION } from "@/features/navigation/motion";
import { useThemeMode } from "@/features/settings/theme-provider";

/** The curve of a pill that moves across the screen. */
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/** The inset of the pill inside the track, equal to the padding of the track. */
const INSET = 4;

/** One tab of a segmented control. */
export type SegmentedTab<T extends string> = {
  id: T;
  label: string;
};

/**
 * The colors of the segmented control.
 *
 * The control follows the theme of the app by default. A page that carries
 * its own field (the Home page) passes the colors of its own palette, so the
 * tabs never sit on a field they do not belong to.
 */
export type SegmentedTabsPalette = {
  /** The surface of the control. */
  track: string;
  /** The surface of the selected pill. */
  pill: string;
  /** The ink of the selected tab. */
  selected: string;
  /** The ink of the tabs that are not selected. */
  muted: string;
};

/**
 * The tabs at the top of a page.
 *
 * A page that holds two peer views (the plan and the workout, the dishes
 * and the menu, the chat and the analysis) switches between them with this
 * control. The views are peers, so the control never pushes a screen: the
 * back gesture never walks between them.
 *
 * The selected pill slides to the tab the user pressed, so the eye follows
 * the change. The pill is absolutely positioned and has no children, so
 * moving it never lays the labels out again; it runs on the UI thread. The
 * system setting for less motion puts it in place without the slide.
 *
 * The control is the Mobile equivalent of a tab list: it announces itself as
 * a tab list and every segment as a tab with its selected state.
 */
export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  palette,
  testID,
}: {
  tabs: readonly SegmentedTab<T>[];
  value: T;
  onChange: (id: T) => void;
  /** The colors of the control. Defaults to the theme of the app. */
  palette?: SegmentedTabsPalette;
  testID?: string;
}) {
  const { mode } = useThemeMode();
  const theme = paletteFor(mode);
  const colors = palette ?? {
    track: theme.mist,
    pill: theme.brandSurface,
    selected: theme.onBrandSurface,
    muted: theme.muted,
  };

  // Measured once per layout, never per frame.
  const [layouts, setLayouts] = useState<Partial<Record<T, LayoutRectangle>>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const isPlaced = useRef(false);

  useEffect(() => {
    const layout = layouts[value];

    if (!layout) {
      return;
    }

    // The first placement is not an animation: the pill is simply there.
    if (!isPlaced.current) {
      isPlaced.current = true;
      x.set(layout.x);
      width.set(layout.width);
      return;
    }

    const config = {
      duration: MOTION.indicator,
      easing: EASE_IN_OUT,
      reduceMotion: ReduceMotion.System,
    };

    x.set(withTiming(layout.x, config));
    width.set(withTiming(layout.width, config));
  }, [layouts, value, width, x]);

  const pillStyle = useAnimatedStyle(() => ({
    width: width.get(),
    transform: [{ translateX: x.get() }],
  }));

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.root, { backgroundColor: colors.track }]}
      testID={testID}
    >
      {layouts[value] ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.pill, { backgroundColor: colors.pill }, pillStyle]}
          testID={testID ? `${testID}-pill` : undefined}
        />
      ) : null}

      {tabs.map((tab) => {
        const selected = tab.id === value;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={tab.id}
            onLayout={(event) => {
              const layout = event.nativeEvent.layout;
              setLayouts((current) => {
                const previous = current[tab.id];

                return previous &&
                  previous.x === layout.x &&
                  previous.width === layout.width
                  ? current
                  : { ...current, [tab.id]: layout };
              });
            }}
            onPress={() => {
              if (!selected) {
                // The haptic fires on the press, with the start of the slide.
                void Haptics.selectionAsync();
                onChange(tab.id);
              }
            }}
            style={[
              styles.segment,
              // Until the pill is measured, the selected tab paints its own
              // background, so the first frame never shows no selection.
              selected && !layouts[value]
                ? { backgroundColor: colors.pill }
                : null,
            ]}
            testID={testID ? `${testID}-${tab.id}` : undefined}
          >
            <AivoText
              numberOfLines={1}
              style={[
                styles.label,
                { color: selected ? colors.selected : colors.muted },
              ]}
            >
              {tab.label}
            </AivoText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    borderRadius: FeatureRadius.pill,
    padding: INSET,
    gap: INSET,
  },
  pill: {
    position: "absolute",
    top: INSET,
    bottom: INSET,
    left: 0,
    borderRadius: FeatureRadius.pill,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: FeatureRadius.pill,
    paddingHorizontal: 8,
  },
  label: {
    ...Typography.label,
  },
});
