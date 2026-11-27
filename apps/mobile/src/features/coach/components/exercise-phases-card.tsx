import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { copyText, copyTextParts, type Locale } from "@aivo/i18n";
import type {
  ExerciseCameraSummary,
  ExerciseGuidePhase,
} from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { useGuideColors } from "../guide-theme";
import { CoachRadius, CoachSpacing } from "../scale";

/**
 * The phases of the movement.
 *
 * A phase is a step of the movement: the preparation, the descent and the
 * ascent. The title and the body of a phase come from the catalogue of the
 * product, so the guide never describes a movement the coach does not
 * measure.
 */
export function ExercisePhasesSection({
  phases,
  locale,
}: {
  /** The phases of the movement. */
  phases: readonly ExerciseGuidePhase[];
  /** The language of the reader. */
  locale: Locale;
}) {
  const { t } = useLocale();
  const colors = useGuideColors();

  if (phases.length === 0) {
    return null;
  }

  return (
    <View style={styles.section} testID="exercise-guide-phases">
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <View style={[styles.dot, { backgroundColor: colors.brand }]} />
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("stitch.coach.guide.techniqueTitle")}
          </AivoText>
        </View>

        <AivoText style={[styles.hint, { color: colors.muted }]}>
          {t("coach.guide.phase.count", { count: phases.length })}
        </AivoText>
      </View>

      {phases.map((phase, index) => (
        <View
          key={phase.id}
          style={[
            styles.phase,
            {
              backgroundColor: colors.surface,
              borderColor: colors.line,
              borderLeftColor: colors.brand,
            },
          ]}
          testID={`exercise-guide-phase-${phase.id}`}
        >
          <View style={[styles.badge, { backgroundColor: colors.surfaceHigh }]}>
            <AivoText style={[styles.badgeText, { color: colors.brand }]}>
              {index + 1}
            </AivoText>
          </View>

          <View style={styles.phaseBody}>
            <View style={styles.phaseHeader}>
              <AivoText style={[styles.phaseTitle, { color: colors.brand }]}>
                {copyText(locale, phase.title)}
              </AivoText>

              {/*
                The tag of the phase.

                It carries the one number that matters in the phase, so the
                reader can check it without reading the whole sentence.
              */}
              {phase.tag ? (
                <View
                  style={[
                    styles.tag,
                    {
                      backgroundColor: colors.surfaceHigh,
                      borderColor: colors.line,
                    },
                  ]}
                >
                  <AivoText style={[styles.tagText, { color: colors.brand }]}>
                    {copyText(locale, phase.tag)}
                  </AivoText>
                </View>
              ) : null}
            </View>

            <AivoText style={[styles.phaseText, { color: colors.ink }]}>
              {copyTextParts(locale, phase.body).map((part, partIndex) => (
                <AivoText
                  key={`${phase.id}-${partIndex}`}
                  style={
                    part.highlighted
                      ? { color: colors.highlight, fontWeight: "700" }
                      : undefined
                  }
                >
                  {part.text}
                </AivoText>
              ))}
            </AivoText>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * The summary of the setup of the camera.
 *
 * It names the angle the exercise is calibrated with and explains how the
 * phone is placed. The summary comes from the catalogue of the product.
 */
export function ExerciseCameraSummarySection({
  camera,
  locale,
}: {
  /** The summary of the setup, when the exercise has one. */
  camera: ExerciseCameraSummary | null;
  /** The language of the reader. */
  locale: Locale;
}) {
  const colors = useGuideColors();

  if (!camera) {
    return null;
  }

  return (
    <View
      style={[
        styles.camera,
        { backgroundColor: colors.surface, borderColor: colors.line },
      ]}
      testID="exercise-guide-camera-summary"
    >
      <View style={[styles.cameraBadge, { backgroundColor: colors.surfaceHigh }]}>
        <Ionicons color={colors.brand} name="locate" size={16} />
      </View>

      <View style={styles.cameraBody}>
        <AivoText style={[styles.cameraTitle, { color: colors.brand }]}>
          {copyText(locale, camera.angle)}
        </AivoText>
        <AivoText style={[styles.cameraText, { color: colors.ink }]}>
          {copyText(locale, camera.body)}
        </AivoText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: CoachSpacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: CoachSpacing.sm,
  },
  headerTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  hint: {
    ...Typography.caption,
  },
  phase: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: CoachSpacing.md,
    borderRadius: CoachRadius.lg,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: CoachSpacing.lg,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: CoachRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    ...Typography.small,
    fontWeight: "800",
  },
  phaseBody: {
    flex: 1,
    gap: CoachSpacing.xs,
  },
  phaseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: CoachSpacing.sm,
  },
  phaseTitle: {
    ...Typography.caption,
    fontWeight: "800",
    flexShrink: 1,
  },
  tag: {
    borderRadius: CoachRadius.xs,
    borderWidth: 1,
    paddingHorizontal: CoachSpacing.sm,
    paddingVertical: 2,
  },
  tagText: {
    fontSize: 10,
    fontWeight: "700",
  },
  phaseText: {
    ...Typography.small,
    lineHeight: 20,
  },
  camera: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: CoachSpacing.md,
    borderRadius: CoachRadius.lg,
    borderWidth: 1,
    padding: CoachSpacing.lg,
  },
  cameraBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  cameraBody: {
    flex: 1,
    gap: 2,
  },
  cameraTitle: {
    ...Typography.caption,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  cameraText: {
    ...Typography.small,
    lineHeight: 20,
  },
});
