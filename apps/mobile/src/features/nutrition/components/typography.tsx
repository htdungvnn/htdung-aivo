import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { useNutritionColors } from "../theme";
import { NutritionRadius, NutritionSpacing } from "../scale";

import { AivoText } from "@/components/aivo-text";

/**
 * The heading of a nutrition screen.
 */
export function NutritionTitle({ children }: { children: string }) {
  const styles = useStyles();

  return <AivoText style={styles.title}>{children}</AivoText>;
}

/**
 * The supporting text of a nutrition screen.
 */
export function NutritionLead({ children }: { children: string }) {
  const styles = useStyles();

  return <AivoText style={styles.lead}>{children}</AivoText>;
}

/**
 * A label above a group of values.
 */
export function NutritionLabel({ children }: { children: string }) {
  const styles = useStyles();

  return <AivoText style={styles.label}>{children}</AivoText>;
}

/**
 * An error message.
 *
 * The message is announced by the screen reader so a failure is never
 * communicated by color alone.
 */
export function NutritionError({ children }: { children: string }) {
  const styles = useStyles();

  return (
    <View accessibilityLiveRegion="polite" style={styles.errorBox}>
      <AivoText accessibilityRole="alert" style={styles.errorText}>
        {children}
      </AivoText>
    </View>
  );
}

/**
 * A progress bar toward a target.
 *
 * A day with no meal in it shows a dash instead of a zero, so the user does
 * not read an empty day as a failure.
 */
export function NutritionBar({
  label,
  current,
  isEmpty = false,
  target,
  unit,
  emptyLabel = "—",
}: {
  label: string;
  current: number;
  /** True when the user logged nothing at all today. */
  isEmpty?: boolean;
  target: number;
  unit: string;
  /** The dash shown instead of a value on an empty day. */
  emptyLabel?: string;
}) {
  const styles = useStyles();
  const colors = useNutritionColors();
  const ratio = target === 0 ? 0 : current / target;
  const percent = Math.min(100, Math.round(ratio * 100));

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${Math.round(current)} of ${Math.round(target)}${unit}`}
      accessibilityRole="progressbar"
      style={styles.barGroup}
    >
      <View style={styles.barLabelRow}>
        <AivoText style={styles.barLabel}>{label}</AivoText>
        <AivoText style={styles.barValue}>
          {isEmpty ? emptyLabel : `${Math.round(current)} / ${Math.round(target)}`}
          {isEmpty ? "" : unit}
        </AivoText>
      </View>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            {
              width: `${percent}%`,
              backgroundColor: ratio > 1 ? colors.accent : colors.brand,
            },
          ]}
        />
      </View>
    </View>
  );
}

/**
 * The styles of the typography.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useNutritionColors();

  return useMemo(
    () =>
      StyleSheet.create({
        title: {
          color: colors.ink,
          fontSize: 30,
          fontWeight: "800",
          letterSpacing: -0.8,
          lineHeight: 36,
        },
        lead: {
          color: colors.muted,
          fontSize: 16,
          lineHeight: 24,
          marginTop: NutritionSpacing.sm,
        },
        label: {
          color: colors.brand,
          fontSize: 14,
          fontWeight: "700",
          opacity: 0.7,
          letterSpacing: 0.6,
        },
        errorBox: {
          marginTop: NutritionSpacing.lg,
        },
        errorText: {
          color: colors.danger,
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "600",
        },
        barGroup: {
          gap: NutritionSpacing.xs,
        },
        barLabelRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "baseline",
        },
        barLabel: {
          color: colors.muted,
          fontSize: 14,
          fontWeight: "600",
        },
        barValue: {
          color: colors.ink,
          fontSize: 14,
          fontWeight: "700",
        },
        barTrack: {
          height: 8,
          borderRadius: NutritionRadius.pill,
          backgroundColor: colors.mist,
          overflow: "hidden",
        },
        barFill: {
          height: "100%",
          borderRadius: NutritionRadius.pill,
        },
      }),
    [colors],
  );
}
