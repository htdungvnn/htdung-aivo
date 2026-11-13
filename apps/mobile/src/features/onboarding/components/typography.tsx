import { StyleSheet, Text, View } from "react-native";

import {
  OnboardingColors,
  OnboardingRadius,
  OnboardingSpacing,
} from "../theme";

/**
 * The heading of an onboarding step.
 */
export function OnboardingTitle({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

/**
 * The supporting text of an onboarding step.
 */
export function OnboardingLead({ children }: { children: string }) {
  return <Text style={styles.lead}>{children}</Text>;
}

/**
 * The explanation of why AIVO asks the question.
 */
export function OnboardingContext({ children }: { children: string }) {
  return (
    <View style={styles.context}>
      <Text style={styles.contextLabel}>Why AIVO asks</Text>
      <Text style={styles.contextText}>{children}</Text>
    </View>
  );
}

/**
 * The label of a group of options.
 */
export function OnboardingFieldsetLabel({ children }: { children: string }) {
  return <Text style={styles.fieldsetLabel}>{children}</Text>;
}

/**
 * The hint below a group of options.
 */
export function OnboardingHint({ children }: { children: string }) {
  return <Text style={styles.hint}>{children}</Text>;
}

/**
 * An error message.
 *
 * The message is announced by the screen reader so the failure is not
 * communicated by color alone.
 */
export function OnboardingError({ children }: { children: string }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.errorBox}>
      <Text accessibilityRole="alert" style={styles.errorText}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: OnboardingColors.ink,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.8,
    lineHeight: 36,
  },
  lead: {
    color: OnboardingColors.muted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: OnboardingSpacing.sm,
  },
  context: {
    backgroundColor: OnboardingColors.mist,
    borderRadius: OnboardingRadius.lg,
    padding: OnboardingSpacing.lg,
    marginTop: OnboardingSpacing.lg,
  },
  contextLabel: {
    color: OnboardingColors.forest,
    fontSize: 13,
    fontWeight: "700",
    opacity: 0.7,
  },
  contextText: {
    color: OnboardingColors.forest,
    fontSize: 15,
    lineHeight: 23,
    marginTop: OnboardingSpacing.xs,
  },
  fieldsetLabel: {
    color: OnboardingColors.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  hint: {
    color: OnboardingColors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 2,
  },
  errorBox: {
    marginTop: OnboardingSpacing.lg,
  },
  errorText: {
    color: OnboardingColors.danger,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
});
