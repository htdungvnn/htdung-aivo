import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import {
  useOnboardingColors,
} from "../theme";
import {
  OnboardingRadius,
  OnboardingSpacing,
} from "../scale";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The heading of an onboarding step.
 */
export function OnboardingTitle({ children }: { children: string }) {
  const styles = useStyles();

  return <AivoText style={styles.title}>{children}</AivoText>;
}

/**
 * The supporting text of an onboarding step.
 */
export function OnboardingLead({ children }: { children: string }) {
  const styles = useStyles();

  return <AivoText style={styles.lead}>{children}</AivoText>;
}

/**
 * The explanation of why AIVO asks the question.
 */
export function OnboardingContext({ children }: { children: string }) {
  const styles = useStyles();
  const { t } = useLocale();

  return (
    <View style={styles.context}>
      <AivoText style={styles.contextLabel}>{t("onboarding.whyAivoAsks")}</AivoText>
      <AivoText style={styles.contextText}>{children}</AivoText>
    </View>
  );
}

/**
 * The label of a group of options.
 */
export function OnboardingFieldsetLabel({ children }: { children: string }) {
  const styles = useStyles();

  return <AivoText style={styles.fieldsetLabel}>{children}</AivoText>;
}

/**
 * The hint below a group of options.
 */
export function OnboardingHint({ children }: { children: string }) {
  const styles = useStyles();

  return <AivoText style={styles.hint}>{children}</AivoText>;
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
      <AivoText accessibilityRole="alert" style={styles.errorText}>
        {children}
      </AivoText>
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
          fontSize: 14,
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
          fontSize: 14,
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
