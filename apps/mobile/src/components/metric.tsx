import { StyleSheet, View, type ViewProps } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * One measured value of a screen.
 *
 * The metric is the shape every number of the product takes when it is shown
 * next to its name: the name is small and quiet, the value is large and
 * dark.
 *
 * The component is the Mobile equivalent of `Metric` of `@aivo/ui`. The two
 * never share an implementation: one renders DOM elements, the other renders
 * React Native elements.
 */
export type MetricProps = ViewProps & {
  /** The name of the metric. */
  label: string;
  /** The value of the metric. */
  value: string;
};

export function Metric({ label, value, style, ...rest }: MetricProps) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      style={[styles.metric, { backgroundColor: colors.mist }, style]}
      {...rest}
    >
      <AivoText style={[styles.metricLabel, { color: colors.muted }]}>
        {label}
      </AivoText>

      <AivoText style={[styles.metricValue, { color: colors.ink }]}>
        {value}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  metric: {
    flexGrow: 1,
    flexBasis: "45%",
    padding: FeatureSpacing.md,
    borderRadius: FeatureRadius.md,
    gap: 2,
  },
  metricLabel: {
    ...Typography.caption,
  },
  metricValue: {
    ...Typography.subheading,
    fontWeight: "700",
  },
});
