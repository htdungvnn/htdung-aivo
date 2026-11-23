import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { AnalysisRadius, AnalysisSpacing } from "../scale";
import { useAnalysisColors } from "../theme";

/**
 * One tile of the report.
 *
 * A tile is a small metric inside a card: a label, a number and a note. The
 * note is a state of the user, so it is written in the language of the
 * visitor and it never carries a number of its own.
 */
export function ReportTile({
  label,
  value,
  unit,
  note,
  noteVars,
  highlight,
  style,
  testID,
}: {
  /** The label of the metric. */
  label: string;
  /** The value of the metric, already formatted. */
  value: string | null;
  /** The unit of the value, written next to the number. */
  unit?: string;
  /** The note under the value, already written for the visitor. */
  note?: string;
  /** The values of the note, when it is a key of the dictionary. */
  noteVars?: Record<string, string | number>;
  /** True when the value is the one the user came for. */
  highlight?: boolean;
  /** The style of the tile, so a grid can place it. */
  style?: object;
  testID?: string;
}) {
  const colors = useAnalysisColors();
  const { t } = useLocale();

  return (
    <View
      style={[styles.tile, { backgroundColor: colors.surfaceHigh }, style]}
      testID={testID}
    >
      <AivoText style={[styles.label, { color: colors.muted }]}>{label}</AivoText>

      <View style={styles.valueRow}>
        <AivoText
          style={[
            styles.value,
            { color: highlight ? colors.brand : colors.ink },
          ]}
        >
          {value ?? t("analysis.missing")}
        </AivoText>

        {unit ? (
          <AivoText style={[styles.unit, { color: colors.muted }]}>{unit}</AivoText>
        ) : null}
      </View>

      {note ? (
        <AivoText
          numberOfLines={2}
          style={[styles.note, { color: colors.tertiary }]}
        >
          {note}
        </AivoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: "45%",
    borderRadius: AnalysisRadius.lg,
    paddingHorizontal: AnalysisSpacing.md,
    paddingVertical: AnalysisSpacing.sm,
    gap: 2,
  },
  label: {
    ...Typography.caption,
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  value: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  unit: {
    ...Typography.caption,
  },
  note: {
    ...Typography.caption,
    marginTop: 2,
  },
});
