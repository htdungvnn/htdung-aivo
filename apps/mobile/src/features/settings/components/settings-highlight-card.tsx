import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useSettingsColors } from "@/features/settings/settings-theme";

/**
 * The highlighted card of the daily target.
 *
 * The card carries the numbers AIVO computes for the user. It is the one
 * block of the page that is not a row, because the target is a result and
 * not a value the user typed.
 *
 * The card is a gradient, so it never reads as a row the user can edit.
 */
export function SettingsHighlightCard({
  children,
  description,
  testID,
}: {
  /** The numbers of the target. */
  children: React.ReactNode;
  /** The sentence under the numbers. */
  description?: string;
  testID?: string;
}) {
  const colors = useSettingsColors();

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.card, borderColor: colors.hairline },
      ]}
      testID={testID}
    >
      <AivoText style={[styles.value, { color: colors.brand }]}>{children}</AivoText>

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
    borderRadius: FeatureRadius.xl,
    borderWidth: 1,
    padding: FeatureSpacing.xl,
    gap: FeatureSpacing.sm,
  },
  value: {
    ...Typography.subheading,
    fontWeight: "700",
  },
  description: {
    ...Typography.small,
  },
});
