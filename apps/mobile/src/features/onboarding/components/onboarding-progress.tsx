import { StyleSheet, Text, View } from "react-native";

import { stepNumber, TOTAL_STEPS } from "@aivo/onboarding-content";
import type { OnboardingStep } from "@aivo/types";

import { OnboardingColors } from "../theme";

/**
 * The progress indicator.
 *
 * A bar is used instead of a list of step names: the user needs to know where
 * they are and that the flow ends, not what comes three screens later.
 */
export function OnboardingProgress({ step }: { step: OnboardingStep }) {
  const current = stepNumber(step);
  const percentage = Math.round((current / TOTAL_STEPS) * 100);

  return (
    <View style={styles.container}>
      <View
        accessibilityLabel={`Step ${current} of ${TOTAL_STEPS}`}
        accessibilityRole="progressbar"
        accessibilityValue={{ max: TOTAL_STEPS, min: 0, now: current }}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${percentage}%` }]} />
      </View>
      <Text style={styles.label}>
        Step {current} of {TOTAL_STEPS}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: OnboardingColors.line,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: OnboardingColors.forest,
  },
  label: {
    color: OnboardingColors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
});
