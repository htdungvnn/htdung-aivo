import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useSettingsColors } from "@/features/settings/settings-theme";

/**
 * The header of a page of the settings.
 *
 * The header names the page and says what it is for. It never draws a back
 * affordance: the page that opens on a stack carries its own, because only
 * that page knows whether it can go back.
 */
export function SettingsHeader({
  description,
  title,
  testID,
}: {
  /** The name of the page. */
  title: string;
  /** The sentence that says what the page is for. */
  description?: string;
  testID?: string;
}) {
  const colors = useSettingsColors();

  return (
    <View style={styles.root} testID={testID}>
      <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>

      {description ? (
        <AivoText style={[styles.description, { color: colors.muted }]}>
          {description}
        </AivoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: FeatureSpacing.xs,
  },
  title: {
    ...Typography.title,
  },
  description: {
    ...Typography.small,
  },
});
