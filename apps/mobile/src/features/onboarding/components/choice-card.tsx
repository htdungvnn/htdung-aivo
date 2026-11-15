import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  MIN_TOUCH_TARGET,
  useOnboardingColors,
} from "../theme";
import {
  OnboardingRadius,
  OnboardingSpacing,
} from "../scale";

import { AivoText } from "@/components/aivo-text";

/** The props of a single choice card. */
export type ChoiceCardProps = {
  /** The visible label of the option. */
  label: string;
  /** The explanation of the option. */
  description?: string;
  /** Whether the option is the current answer. */
  selected: boolean;
  /** Called when the user selects the option. */
  onPress: () => void;
  /** The accessibility label of the option. */
  accessibilityLabel?: string;
  testID?: string;
};

/**
 * A single selectable option.
 *
 * The card is the touch target, the radio indicator is the state. The whole
 * card is one accessibility element so a screen reader announces the option
 * and its state as a single choice.
 */
export function ChoiceCard({
  label,
  description,
  selected,
  onPress,
  accessibilityLabel,
  testID,
}: ChoiceCardProps) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <View style={[styles.indicator, selected && styles.indicatorSelected]}>
        {selected ? <View style={styles.indicatorDot} /> : null}
      </View>
      <View style={styles.content}>
        <AivoText style={[styles.label, selected && styles.labelSelected]}>
          {label}
        </AivoText>
        {description ? (
          <AivoText style={styles.description}>{description}</AivoText>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * The props of a multi choice chip.
 */
export type ChoiceChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
};

/**
 * A selectable chip used where several answers are allowed.
 */
export function ChoiceChip({
  label,
  selected,
  onPress,
  testID,
}: ChoiceChipProps) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AivoText style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The styles of the choices.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useOnboardingColors();

  return useMemo(
    () =>
      StyleSheet.create({
        card: {
          flexDirection: "row",
          alignItems: "center",
          gap: OnboardingSpacing.md,
          minHeight: MIN_TOUCH_TARGET + 8,
          paddingVertical: OnboardingSpacing.md,
          paddingHorizontal: OnboardingSpacing.lg,
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1.5,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        },
        cardSelected: {
          borderColor: colors.brand,
          backgroundColor: colors.mist,
        },
        pressed: {
          opacity: 0.75,
        },
        indicator: {
          width: 22,
          height: 22,
          borderRadius: 999,
          borderWidth: 2,
          borderColor: colors.line,
          alignItems: "center",
          justifyContent: "center",
        },
        indicatorSelected: {
          borderColor: colors.brand,
        },
        indicatorDot: {
          width: 10,
          height: 10,
          borderRadius: 999,
          backgroundColor: colors.brand,
        },
        content: {
          flex: 1,
        },
        label: {
          color: colors.ink,
          fontSize: 16,
          fontWeight: "600",
        },
        labelSelected: {
          color: colors.brand,
        },
        description: {
          color: colors.muted,
          fontSize: 14,
          lineHeight: 20,
          marginTop: 2,
        },
        chip: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: OnboardingSpacing.lg,
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1.5,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        },
        chipSelected: {
          borderColor: colors.brand,
          backgroundColor: colors.mist,
        },
        chipLabel: {
          color: colors.muted,
          fontSize: 15,
          fontWeight: "600",
        },
        chipLabelSelected: {
          color: colors.brand,
        },
      }),
    [colors],
  );
}
