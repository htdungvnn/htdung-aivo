import { StyleSheet, View, type ViewProps } from "react-native";

import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { useSettingsColors } from "@/features/settings/settings-theme";

/**
 * A card of the settings.
 *
 * The card holds the rows of a section. It draws the surface of the forest
 * field and the hairline between its rows, so a row never draws its own
 * separator and a screen never has to know how a card is built.
 *
 * The rows divide themselves, so a card never has to know how many rows it
 * holds.
 */
export type SettingsCardProps = ViewProps & {
  children: React.ReactNode;
};

export function SettingsCard({ children, style, ...rest }: SettingsCardProps) {
  const colors = useSettingsColors();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.hairline },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: FeatureRadius.xl,
    borderWidth: 1,
    overflow: "hidden",
    paddingHorizontal: FeatureSpacing.lg,
  },
});
