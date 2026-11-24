/**
 * The primitives of the Meals destination.
 *
 * The destination carries the deep forest field of the app, so its blocks
 * are drawn with the palette of the forest and with the scale of the Meals.
 * The primitives live here, so the setup view and the view of today read as
 * one page and never drift apart.
 */

import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { MealsRadius, MealsSpacing } from "./scale";
import { useMealsColors } from "./theme";

/**
 * A card of the Meals destination.
 *
 * The card is the surface of the destination: a deep forest block with the
 * generous radius of the design of the brand. It never carries a sentence of
 * its own, so the copy of a screen stays in the screen.
 */
export function MealsCard({
  title,
  trailing,
  children,
  testID,
}: {
  /** The eyebrow of the card. */
  title?: string;
  /** The element at the end of the header row. */
  trailing?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
}) {
  const colors = useMealsColors();
  const styles = useStyles();

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID={testID}
    >
      {title ? (
        <View style={styles.header}>
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {title}
          </AivoText>

          {trailing}
        </View>
      ) : null}

      {children}
    </View>
  );
}

/**
 * A row inside a card.
 *
 * The row is the inset of a card: a block that sits on the surface of the
 * card and carries its own border.
 */
export function MealsRow({
  children,
  testID,
}: {
  children: React.ReactNode;
  testID?: string;
}) {
  const colors = useMealsColors();
  const styles = useStyles();

  return (
    <View
      style={[styles.row, { backgroundColor: colors.surfaceLow }]}
      testID={testID}
    >
      {children}
    </View>
  );
}

/**
 * A chip of a filter.
 *
 * The chip is the pill of the destination. A selected chip wears the
 * readable green of the brand, an unselected one stays muted, so the choice
 * of the user is never carried by color alone.
 */
export function MealsChip({
  label,
  selected,
  onPress,
  testID,
}: {
  /** The word of the chip. */
  label: string;
  /** True when the chip is the selected one. */
  selected: boolean;
  /** What happens when the chip is pressed. */
  onPress: () => void;
  testID?: string;
}) {
  const colors = useMealsColors();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.surfaceLow : colors.surface,
          borderColor: selected ? colors.brand : colors.line,
        },
        pressed ? styles.pressed : null,
      ]}
      testID={testID}
    >
      <AivoText
        style={[
          styles.chipText,
          { color: selected ? colors.brand : colors.muted },
        ]}
      >
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * A progress bar toward a target.
 *
 * The bar shows the share the server computed, so the screen never divides
 * one number by another to draw a progress.
 */
export function MealsProgressBar({
  label,
  value,
  progress,
  color,
  testID,
}: {
  /** The name of the metric. */
  label: string;
  /** The value and the target, already formatted. */
  value: string;
  /** The share of the target that was reached, from 0 to 1. */
  progress: number | null;
  /** The color of the fill. */
  color: string;
  testID?: string;
}) {
  const colors = useMealsColors();
  const styles = useStyles();
  const fill = progress === null ? 0 : Math.min(1, Math.max(0, progress));

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fill * 100) }}
      style={styles.barGroup}
      testID={testID}
    >
      <View style={styles.barLabelRow}>
        <AivoText style={[styles.barLabel, { color: colors.muted }]}>
          {label}
        </AivoText>

        <AivoText style={[styles.barValue, { color: colors.muted }]}>
          {value}
        </AivoText>
      </View>

      <View style={[styles.barTrack, { backgroundColor: colors.surfaceLowest }]}>
        <View
          style={[styles.barFill, { backgroundColor: color, width: `${fill * 100}%` }]}
        />
      </View>
    </View>
  );
}

/**
 * The styles of the primitives.
 */
function useStyles() {
  return useMemo(
    () =>
      StyleSheet.create({
        card: {
          borderRadius: MealsRadius.card,
          padding: MealsSpacing.lg,
          gap: MealsSpacing.md,
        },
        header: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: MealsSpacing.sm,
        },
        eyebrow: {
          ...Typography.eyebrow,
          flexShrink: 1,
        },
        row: {
          borderRadius: MealsRadius.row,
          padding: MealsSpacing.md,
          gap: MealsSpacing.xs,
        },
        chip: {
          minHeight: 40,
          justifyContent: "center",
          paddingHorizontal: MealsSpacing.md,
          borderRadius: MealsRadius.chip,
          borderWidth: 1,
        },
        chipText: {
          ...Typography.caption,
          fontWeight: "700",
        },
        barGroup: {
          gap: 6,
        },
        barLabelRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: MealsSpacing.sm,
        },
        barLabel: {
          ...Typography.caption,
          fontWeight: "600",
        },
        barValue: {
          ...Typography.caption,
          fontWeight: "700",
        },
        barTrack: {
          height: 8,
          borderRadius: MealsRadius.pill,
          overflow: "hidden",
        },
        barFill: {
          height: "100%",
          borderRadius: MealsRadius.pill,
        },
        pressed: {
          opacity: 0.7,
        },
      }),
    [],
  );
}
