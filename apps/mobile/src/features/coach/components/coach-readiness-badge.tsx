import { StyleSheet, View } from "react-native";

import type { ReadinessCategory } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The badge of the readiness of the coach.
 *
 * The badge is the chip of the design: a dot that pulses and the state of
 * the body. The state comes from the engine of the server, so the badge
 * never promises a readiness AIVO has not measured.
 *
 * The badge wears the brand and never the accent: the accent marks the one
 * action of a screen.
 */
export function CoachReadinessBadge({
  readiness,
  testID,
}: {
  /** The category the engine sent, or `null` when there is no state yet. */
  readiness: ReadinessCategory | null;
  testID?: string;
}) {
  const colors = useForestColors();
  const { t } = useLocale();

  if (!readiness) {
    return null;
  }

  const resting =
    readiness === "RECOVERY_RECOMMENDED" ||
    readiness === "MODERATE_RECOVERY_NEEDED";
  const label = resting
    ? t("stitch.workout.resting")
    : t(`coach.readiness.${readiness}`);
  const tone = resting ? colors.danger : colors.brand;

  return (
    <View
      style={[styles.badge, { backgroundColor: colors.surface }]}
      testID={testID ?? "coach-readiness-badge"}
    >
      <View style={[styles.dot, { backgroundColor: tone }]} />
      <AivoText style={[styles.label, { color: tone }]}>{label}</AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: ForestRadius.pill,
    paddingHorizontal: ForestSpacing.md,
    paddingVertical: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    ...Typography.caption,
    fontWeight: "700",
  },
});
