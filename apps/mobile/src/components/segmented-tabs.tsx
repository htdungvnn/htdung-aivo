import { Pressable, StyleSheet, View } from "react-native";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useThemeMode } from "@/features/settings/theme-provider";

/** One tab of a segmented control. */
export type SegmentedTab<T extends string> = {
  id: T;
  label: string;
};

/**
 * The tabs at the top of a page.
 *
 * A page that holds two peer views (the plan and the workout, the dishes
 * and the menu, the chat and the analysis) switches between them with this
 * control. The views are peers, so the control never pushes a screen: the
 * back gesture never walks between them.
 *
 * The control is the Mobile equivalent of a tab list: it announces itself as
 * a tab list and every segment as a tab with its selected state.
 */
export function SegmentedTabs<T extends string>({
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
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.root, { backgroundColor: colors.mist }]}
      testID={testID}
    >
      {tabs.map((tab) => {
        const selected = tab.id === value;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={tab.id}
            onPress={() => {
              if (!selected) {
                onChange(tab.id);
              }
            }}
            style={[
              styles.segment,
              selected ? { backgroundColor: colors.brandSurface } : null,
            ]}
            testID={testID ? `${testID}-${tab.id}` : undefined}
          >
            <AivoText
              numberOfLines={1}
              style={[
                styles.label,
                { color: selected ? colors.onBrandSurface : colors.muted },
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
    padding: 4,
    gap: 4,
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
