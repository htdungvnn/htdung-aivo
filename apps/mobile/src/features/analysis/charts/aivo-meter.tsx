import { StyleSheet, View } from "react-native";
import { paletteFor, type ThemeMode } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";

import { fillOf } from "./chart-data";

/**
 * One row of a meter.
 *
 * The value and the target are already formatted by the caller; the fill is
 * the progress the server sent.
 */
export type AivoMeterRow = {
  id: string;
  label: string;
  /** The progress the server sent, from 0 to 1 and beyond. */
  progress: number | null;
  /** The text at the end of the row, such as "62 / 120 g". */
  valueText: string;
  /** The sentence a screen reader announces. */
  accessibilityLabel: string;
  /** The color of the row, from `chartPaletteFor`. Defaults to the brand. */
  color?: string;
};

/**
 * The meter of AIVO.
 *
 * A meter compares several values with their own target on one scale: the
 * macros of the day, or the components of the score. Each row is a track
 * that fills up to its target. A row past its target fills the whole track
 * in the accent, so an excess is visible without reading the number.
 */
export function AivoMeter({
  rows,
  mode,
  testID,
}: {
  rows: AivoMeterRow[];
  mode: ThemeMode;
  testID?: string;
}) {
  const colors = paletteFor(mode);

  return (
    <View style={styles.root} testID={testID}>
      {rows.map((row) => {
        const fill = fillOf(row.progress);
        const isOver = row.progress !== null && row.progress > 1;
        const tone = row.color ?? colors.brand;

        return (
          <View
            accessibilityLabel={row.accessibilityLabel}
            accessibilityRole="progressbar"
            accessibilityValue={
              fill === null ? undefined : { min: 0, max: 100, now: Math.round(fill * 100) }
            }
            key={row.id}
            style={styles.row}
            testID={testID ? `${testID}-${row.id}` : undefined}
          >
            <View style={styles.header}>
              <AivoText style={[styles.label, { color: colors.ink }]}>{row.label}</AivoText>
              <AivoText style={[styles.value, { color: colors.muted }]}>
                {row.valueText}
              </AivoText>
            </View>

            <View style={[styles.track, { backgroundColor: colors.mist }]}>
              {fill !== null && fill > 0 ? (
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${fill * 100}%`,
                      backgroundColor: tone,
                      // Past the target the row stays its own color and is
                      // marked by its outline, so the excess never changes
                      // the hue a user learned for the metric.
                      borderWidth: isOver ? 2 : 0,
                      borderColor: colors.ink,
                    },
                  ]}
                />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: FeatureSpacing.md,
  },
  row: {
    gap: FeatureSpacing.xs,
  },
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: FeatureSpacing.sm,
  },
  label: {
    ...Typography.small,
    fontWeight: "600",
  },
  value: {
    ...Typography.caption,
  },
  track: {
    height: 8,
    borderRadius: FeatureRadius.pill,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: FeatureRadius.pill,
  },
});
