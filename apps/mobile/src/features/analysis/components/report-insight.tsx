import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { AnalysisRadius, AnalysisSpacing } from "../scale";
import { useAnalysisColors } from "../theme";

/**
 * The kind of an insight of the report.
 *
 * The kind decides the color of the card: a positive insight is the brand
 * green, an insight that needs attention is the amber, and a noted insight is
 * the muted outline. The color never carries the meaning alone: the icon
 * and the label of the kind say it too.
 */
export type ReportInsightKind = "positive" | "attention" | "neutral";

/**
 * The colors of a kind of insight.
 */
function toneOf(
  kind: ReportInsightKind,
  colors: ReturnType<typeof useAnalysisColors>,
): { accent: string; icon: string } {
  if (kind === "attention") {
    return { accent: "#D97706", icon: "#F59E0B" };
  }

  if (kind === "neutral") {
    return { accent: colors.outline, icon: colors.muted };
  }

  return { accent: colors.brand, icon: colors.brand };
}

/**
 * The icon of a kind of insight.
 */
function iconOf(
  kind: ReportInsightKind,
): React.ComponentProps<typeof Ionicons>["name"] {
  if (kind === "attention") {
    return "warning";
  }

  if (kind === "neutral") {
    return "information-circle";
  }

  return "trending-up";
}

/**
 * One insight of the report.
 *
 * The card carries the title and the explanation of the insight the server
 * described, and a colored bar on its left that names the kind of the
 * insight.
 */
export function ReportInsight({
  kind,
  title,
  message,
  testID,
}: {
  /** The kind of the insight. */
  kind: ReportInsightKind;
  /** The title of the insight. */
  title: string;
  /** The explanation of the insight. */
  message: string;
  testID?: string;
}) {
  const colors = useAnalysisColors();
  const tone = toneOf(kind, colors);

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surfaceHigh }]}
      testID={testID}
    >
      <View style={[styles.bar, { backgroundColor: tone.accent }]} />

      <View style={[styles.icon, { backgroundColor: `${tone.accent}22` }]}>
        <Ionicons color={tone.icon} name={iconOf(kind)} size={16} />
      </View>

      <View style={styles.text}>
        <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>
        <AivoText style={[styles.message, { color: colors.muted }]}>
          {message}
        </AivoText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: AnalysisSpacing.sm,
    borderRadius: AnalysisRadius.lg,
    borderLeftWidth: 4,
    borderLeftColor: "transparent",
    padding: AnalysisSpacing.md,
    overflow: "hidden",
  },
  bar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...Typography.small,
    fontWeight: "700",
  },
  message: {
    ...Typography.small,
  },
});
