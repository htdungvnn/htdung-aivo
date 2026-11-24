import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useSettingsColors } from "@/features/settings/settings-theme";

/**
 * The label of a section of the settings.
 *
 * The label names the group of rows that follows it, so the user knows what
 * a card of rows is about. It is always the same, so a screen never styles
 * its own section label.
 */
export function SettingsSectionLabel({
  children,
  testID,
}: {
  /** The name of the section. */
  children: React.ReactNode;
  testID?: string;
}) {
  const colors = useSettingsColors();

  return (
    <View style={styles.root} testID={testID}>
      <AivoText style={[styles.label, { color: colors.brand }]}>
        {children}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: FeatureSpacing.xs,
  },
  label: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
});
