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
 *
 * The header can carry an affordance on its right, such as the button of the
 * information of the user. The tabs then take the rest of the line and shrink
 * to fit it, so the button and the tabs always sit on the same horizontal
 * line and never wrap.
 */
export function PageTabsHeader<T extends string>({
  tabs,
  value,
  onChange,
  trailing,
  palette,
  background,
  testID,
}: {
  tabs: readonly SegmentedTab<T>[];
  value: T;
  onChange: (id: T) => void;
  /**
   * The affordance at the end of the bar.
   *
   * The tabs share the line with it, so the bar never grows a second row.
   */
  trailing?: React.ReactNode;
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
        <View style={styles.tabs}>
          <SegmentedTabs
            onChange={onChange}
            palette={palette}
            tabs={tabs}
            testID={testID}
            value={value}
          />
        </View>

        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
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
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  trailing: {
    flexShrink: 0,
  },
  tabs: {
    // The tabs take the rest of the line and shrink to fit it, so the
    // affordance of the right never pushes them onto a second row.
    flex: 1,
    minWidth: 0,
  },
});
