import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paletteFor } from "@aivo/theme";

import {
  SegmentedTabs,
  type SegmentedTab,
  type SegmentedTabsPalette,
} from "@/components/segmented-tabs";
import { MaxContentWidth, Spacing } from "@/constants/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The space between the fixed tabs and the first line of the content.
 *
 * A page with tabs starts its scroll view with this padding instead of the
 * safe area, because the tabs already sit below the safe area.
 */
export const TABBED_CONTENT_TOP = Spacing.three;

/**
 * The tabs of a page, fixed at the top.
 *
 * Every page that holds two views (the Home, the Plan, the Meals, the AI
 * assistant) draws its tabs with this header, outside of its scroll view: the
 * tabs never scroll away, and they sit at the same position with the same
 * size on every page, so switching a tab or a destination never moves them.
 *
 * A page that carries its own field (the Home) passes the colors of its own
 * palette, so the tabs never sit on a field they do not belong to.
 */
export function PageTabsHeader<T extends string>({
  tabs,
  value,
  onChange,
  palette,
  background,
  testID,
}: {
  tabs: readonly SegmentedTab<T>[];
  value: T;
  onChange: (id: T) => void;
  /** The colors of the tabs. Defaults to the theme of the app. */
  palette?: SegmentedTabsPalette;
  /** The background of the bar. Defaults to the canvas of the theme. */
  background?: string;
  testID?: string;
}) {
  const insets = useSafeAreaInsets();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: background ?? colors.canvas,
          paddingTop: insets.top + Spacing.two,
        },
      ]}
    >
      <View style={styles.inner}>
        <SegmentedTabs
          onChange={onChange}
          palette={palette}
          tabs={tabs}
          testID={testID}
          value={value}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
    zIndex: 1,
  },
  inner: {
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
});
