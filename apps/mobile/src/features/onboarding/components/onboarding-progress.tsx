import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { stepNumber, TOTAL_STEPS } from "@aivo/onboarding-content";
import type { OnboardingStep } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";

import { useOnboardingColors } from "../theme";

/**
 * The progress indicator.
 *
 * A bar is used instead of a list of step names: the user needs to know where
 * they are and that the flow ends, not what comes three screens later.
 */
export function OnboardingProgress({ step }: { step: OnboardingStep }) {
  const styles = useStyles();
  const { t } = useLocale();
  const current = stepNumber(step);
  const percentage = Math.round((current / TOTAL_STEPS) * 100);

  return (
    <View style={styles.container}>
      <View
        accessibilityLabel={t("common.stepOf", {
          current,
          total: TOTAL_STEPS,
        })}
        accessibilityRole="progressbar"
        accessibilityValue={{ max: TOTAL_STEPS, min: 0, now: current }}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${percentage}%` }]} />
      </View>
      <AivoText style={styles.label}>
        {t("common.stepOf", { current, total: TOTAL_STEPS })}
      </AivoText>
    </View>
  );
}

/**
 * The styles of the progress indicator.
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
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        },
        track: {
          flex: 1,
          height: 6,
          borderRadius: 999,
          backgroundColor: colors.line,
          overflow: "hidden",
        },
        fill: {
          height: "100%",
          borderRadius: 999,
          backgroundColor: colors.brand,
        },
        label: {
          color: colors.muted,
          fontSize: 13,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
