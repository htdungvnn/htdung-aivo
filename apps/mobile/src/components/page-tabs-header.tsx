import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paletteFor } from "@aivo/theme";

import { SegmentedTabs, type SegmentedTab } from "@/components/segmented-tabs";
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
 */
export function PageTabsHeader<T extends string>({
  tabs,
  value,
  onChange,
  testID,
}: {
  tabs: readonly SegmentedTab<T>[];
  value: T;
  onChange: (id: T) => void;
  testID?: string;
}) {
  const insets = useSafeAreaInsets();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.canvas, paddingTop: insets.top + Spacing.two },
      ]}
    >
      <View style={styles.inner}>
        <SegmentedTabs onChange={onChange} tabs={tabs} testID={testID} value={value} />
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
