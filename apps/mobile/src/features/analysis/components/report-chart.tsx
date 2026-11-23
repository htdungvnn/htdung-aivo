import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { AnalysisRadius, AnalysisSpacing } from "../scale";
import { useAnalysisColors } from "../theme";

/**
 * The chart panel of the report.
 *
 * The panel is the inset that holds a chart: the darkest block of the
 * forest field, so the chart never fights the card around it. The header
 * names the chart and the line the chart answers.
 */
export function ReportChart({
  title,
  caption,
  legend,
  children,
  testID,
}: {
  /** The name of the chart. */
  title?: string;
  /** The line at the end of the header, such as the target of the metric. */
  caption?: string;
  /** The dot and the name of the series, at the start of the header. */
  legend?: { color: string; label: string };
  children: React.ReactNode;
  testID?: string;
}) {
  const colors = useAnalysisColors();

  return (
    <View
      style={[styles.panel, { backgroundColor: colors.surfaceLowest }]}
      testID={testID}
    >
      <View style={styles.header}>
        {legend ? (
          <View style={styles.legend}>
            <View
              style={[styles.dot, { backgroundColor: legend.color }]}
            />
            <AivoText style={[styles.legendText, { color: colors.ink }]}>
              {legend.label}
            </AivoText>
          </View>
        ) : (
          <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>
        )}

        {caption ? (
          <AivoText style={[styles.caption, { color: colors.muted }]}>
            {caption}
          </AivoText>
        ) : null}
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: AnalysisRadius.lg,
    padding: AnalysisSpacing.md,
    gap: AnalysisSpacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AnalysisSpacing.sm,
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  title: {
    ...Typography.caption,
    fontWeight: "700",
  },
  caption: {
    ...Typography.caption,
  },
});
