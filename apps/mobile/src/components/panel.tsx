import { StyleSheet, View, type ViewProps } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * A section of a screen.
 *
 * The panel draws the surface of the theme and the spacing of its content.
 * The title and the action come from the caller, so the panel never carries
 * a sentence of the interface and never decides what a screen shows.
 *
 * The radius comes from the shared scale, so a panel of the Mobile app has
 * the same shape as a panel of the Web app.
 *
 * The component is the Mobile equivalent of `Panel` of `@aivo/ui`. The two
 * never share an implementation: one renders DOM elements, the other renders
 * React Native elements.
 */
export type PanelProps = ViewProps & {
  title?: string;
  children: React.ReactNode;
};

export function Panel({ title, children, style, ...rest }: PanelProps) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: colors.surface, borderColor: colors.line },
        style,
      ]}
      {...rest}
    >
      {title ? (
        <AivoText style={[styles.title, { color: colors.brand }]}>{title}</AivoText>
      ) : null}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: FeatureRadius.xl,
    borderWidth: 1,
    padding: FeatureSpacing.lg,
    gap: FeatureSpacing.md,
  },
  title: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
});
