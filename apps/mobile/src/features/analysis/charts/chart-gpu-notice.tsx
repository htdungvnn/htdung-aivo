import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The notice of a chart the device cannot draw.
 *
 * Skia 3 renders with the GPU. A device without one still runs the app, but
 * every canvas stays blank, so a chart would show nothing at all and the
 * user would think there is no data.
 *
 * The notice says the truth instead: the device cannot draw the chart. The
 * numbers of the metric stay on the screen, below the chart, so the section
 * still answers its question.
 */
export function ChartGpuNotice({
  height,
  testID = "chart-gpu-notice",
}: {
  /** The height of the space the chart would have taken. */
  height: number;
  testID?: string;
}) {
  const { mode } = useThemeMode();
  const { t } = useLocale();
  const colors = paletteFor(mode);

  return (
    <View
      style={[
        styles.root,
        { height, backgroundColor: colors.surface, borderColor: colors.line },
      ]}
      testID={testID}
    >
      <AivoText style={[styles.text, { color: colors.muted }]}>
        {t("analysis.chart.gpuUnavailable")}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderRadius: FeatureRadius.xl,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: FeatureSpacing.lg,
  },
  text: {
    ...Typography.small,
    textAlign: "center",
  },
});
