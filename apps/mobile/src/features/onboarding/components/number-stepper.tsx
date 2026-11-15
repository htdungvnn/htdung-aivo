import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import {
  MIN_TOUCH_TARGET,
  useOnboardingColors,
} from "../theme";
import {
  OnboardingRadius,
  OnboardingSpacing,
} from "../scale";

/**
 * A numeric answer with a stepper.
 *
 * The number input stays keyboard accessible and the stepper is a convenience
 * for the touchscreen case, not the only way to answer.
 */
export function NumberStepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  testID,
}: {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit: string;
  testID?: string;
}) {
  const styles = useStyles();
  const current = value ?? min;
  // The text the user is typing is kept separate from the value, so a
  // half-typed number never resets while the user types.
  const [text, setText] = useState<string | null>(null);

  const apply = (next: number) => {
    onChange(Math.min(max, Math.max(min, next)));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.row}>
        <Pressable
          accessibilityLabel={`Decrease ${label.toLowerCase()}`}
          accessibilityRole="button"
          accessibilityState={{ disabled: current <= min }}
          disabled={current <= min}
          onPress={() => apply(current - step)}
          style={({ pressed }) => [
            styles.stepButton,
            pressed && styles.pressed,
          ]}
          testID={testID ? `${testID}-decrease` : undefined}
        >
          <Text style={styles.stepLabel}>−</Text>
        </Pressable>

        <View style={styles.valueBox}>
          <TextInput
            accessibilityLabel={label}
            keyboardType="number-pad"
            inputMode="numeric"
            onChangeText={(next) => {
              setText(next);
              const parsed = Number(next);
              if (next.trim() !== "" && Number.isFinite(parsed)) {
                apply(parsed);
              }
            }}
            onBlur={() => setText(null)}
            selectTextOnFocus
            style={styles.input}
            testID={testID}
            value={text ?? String(current)}
          />
          <Text style={styles.unit}>{unit}</Text>
        </View>

        <Pressable
          accessibilityLabel={`Increase ${label.toLowerCase()}`}
          accessibilityRole="button"
          accessibilityState={{ disabled: current >= max }}
          disabled={current >= max}
          onPress={() => apply(current + step)}
          style={({ pressed }) => [
            styles.stepButton,
            pressed && styles.pressed,
          ]}
          testID={testID ? `${testID}-increase` : undefined}
        >
          <Text style={styles.stepLabel}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * The styles of the stepper.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useOnboardingColors();

  return useMemo(
    () =>
      StyleSheet.create({
        container: {
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1.5,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          padding: OnboardingSpacing.lg,
        },
        label: {
          color: colors.muted,
          fontSize: 13,
          fontWeight: "700",
        },
        row: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: OnboardingSpacing.md,
          marginTop: OnboardingSpacing.md,
        },
        stepButton: {
          width: MIN_TOUCH_TARGET,
          height: MIN_TOUCH_TARGET,
          borderRadius: 999,
          borderWidth: 1.5,
          borderColor: colors.line,
          alignItems: "center",
          justifyContent: "center",
        },
        pressed: {
          opacity: 0.6,
        },
        stepLabel: {
          color: colors.brand,
          fontSize: 24,
          fontWeight: "700",
          lineHeight: 28,
        },
        valueBox: {
          flexDirection: "row",
          alignItems: "baseline",
          gap: OnboardingSpacing.xs,
        },
        input: {
          minWidth: 72,
          padding: 0,
          color: colors.ink,
          fontSize: 30,
          fontWeight: "700",
          textAlign: "center",
        },
        unit: {
          color: colors.muted,
          fontSize: 15,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
