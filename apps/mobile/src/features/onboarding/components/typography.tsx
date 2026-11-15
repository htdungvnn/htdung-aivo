import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  useOnboardingColors,
} from "../theme";
import {
  OnboardingRadius,
  OnboardingSpacing,
} from "../scale";

/**
 * The heading of an onboarding step.
 */
export function OnboardingTitle({ children }: { children: string }) {
  const styles = useStyles();

  return <Text style={styles.title}>{children}</Text>;
}

/**
 * The supporting text of an onboarding step.
 */
export function OnboardingLead({ children }: { children: string }) {
  const styles = useStyles();

  return <Text style={styles.lead}>{children}</Text>;
}

/**
 * The explanation of why AIVO asks the question.
 */
export function OnboardingContext({ children }: { children: string }) {
  const styles = useStyles();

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
  const styles = useStyles();

  return <Text style={styles.fieldsetLabel}>{children}</Text>;
}

/**
 * The hint below a group of options.
 */
export function OnboardingHint({ children }: { children: string }) {
  const styles = useStyles();

  return <Text style={styles.hint}>{children}</Text>;
}

/**
 * An error message.
 *
 * The message is announced by the screen reader so the failure is not
 * communicated by color alone.
 */
export function OnboardingError({ children }: { children: string }) {
  const styles = useStyles();

  return (
    <View accessibilityLiveRegion="polite" style={styles.errorBox}>
      <Text accessibilityRole="alert" style={styles.errorText}>
        {children}
      </Text>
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
  const colors = useOnboardingColors();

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
          marginTop: OnboardingSpacing.sm,
        },
        context: {
          backgroundColor: colors.mist,
          borderRadius: OnboardingRadius.xl,
          padding: OnboardingSpacing.lg,
          marginTop: OnboardingSpacing.lg,
        },
        contextLabel: {
          color: colors.brand,
          fontSize: 13,
          fontWeight: "700",
          opacity: 0.7,
        },
        contextText: {
          color: colors.brand,
          fontSize: 15,
          lineHeight: 23,
          marginTop: OnboardingSpacing.xs,
        },
        fieldsetLabel: {
          color: colors.ink,
          fontSize: 15,
          fontWeight: "700",
        },
        hint: {
          color: colors.muted,
          fontSize: 13,
          lineHeight: 20,
          marginTop: 2,
        },
        errorBox: {
          marginTop: OnboardingSpacing.lg,
        },
        errorText: {
          color: colors.danger,
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
