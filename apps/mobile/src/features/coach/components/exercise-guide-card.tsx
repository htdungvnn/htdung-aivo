import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CAMERA_SETUP_STEPS, type ExerciseGuide } from "@aivo/coach-content";
import { copyText, type Locale } from "@aivo/i18n";
import type { CameraView, ExerciseGuideMistake } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import {
  bottomCueKey,
  cameraCueKey,
  cameraStepCueKey,
  mistakeCueKey,
  startCueKey,
} from "../guide-view-model";
import { useGuideColors } from "../guide-theme";
import { CoachRadius, CoachSpacing } from "../scale";

/**
 * The camera section of the guide.
 *
 * The section answers the first question of the user: where does the phone
 * go. The steps come from the catalogue of the coach, so the screen never
 * describes a setup the coach does not use.
 */
export function ExerciseCameraSection({
  guide,
  cameraView,
}: {
  /** The guide of the exercise. */
  guide: ExerciseGuide;
  /** The angle the exercise is calibrated with. */
  cameraView: CameraView | null;
}) {
  const { t } = useLocale();
  const colors = useGuideColors();

  return (
    <View style={styles.section} testID="exercise-guide-camera">
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("stitch.coach.guide.setupTitle")}
      </AivoText>

      <AivoText style={[styles.lead, { color: colors.ink }]}>
        {t(cameraCueKey(guide))}
      </AivoText>

      {CAMERA_SETUP_STEPS.map((step, index) => (
        <View key={step} style={styles.step}>
          <View style={[styles.stepBadge, { backgroundColor: colors.surfaceHigh }]}>
            <AivoText style={[styles.stepNumber, { color: colors.brand }]}>
              {index + 1}
            </AivoText>
          </View>

          <AivoText style={[styles.stepText, { color: colors.muted }]}>
            {t(cameraStepCueKey(step))}
          </AivoText>
        </View>
      ))}

      {/*
        The view the camera needs.

        The view comes from the profile of the exercise, so the guide never
        contradicts the session that opens after it. The distance is not
        shown: AIVO has no calibrated value for it.
      */}
      {cameraView ? (
        <View style={[styles.viewCard, { backgroundColor: colors.surfaceLow }]}>
          <Ionicons color={colors.brand} name="videocam-outline" size={18} />
          <AivoText style={[styles.viewText, { color: colors.muted }]}>
            {cameraView === "LEFT_SIDE" || cameraView === "RIGHT_SIDE"
              ? t("stitch.coach.guide.sideView")
              : cameraView === "FRONT"
                ? t("stitch.coach.guide.frontView")
                : t("stitch.coach.guide.fullBody")}
          </AivoText>
        </View>
      ) : null}
    </View>
  );
}

/**
 * The technique section of the guide.
 *
 * The section answers the second question of the user: how does the movement
 * look. The start and the bottom position come from the guide of the
 * exercise, so the screen never describes a movement the coach does not
 * measure.
 */
export function ExerciseTechniqueSection({
  guide,
  exerciseName,
}: {
  /** The guide of the exercise. */
  guide: ExerciseGuide;
  /** The name of the exercise. */
  exerciseName: string;
}) {
  const { t } = useLocale();
  const colors = useGuideColors();

  return (
    <View style={styles.section} testID="exercise-guide-form">
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("stitch.coach.guide.techniqueTitle")}
      </AivoText>

      <AivoText style={[styles.lead, { color: colors.ink }]}>
        {exerciseName}
      </AivoText>

      <View style={styles.cue}>
        <Ionicons color={colors.brand} name="arrow-up-circle" size={18} />
        <View style={styles.cueBody}>
          <AivoText style={[styles.cueTitle, { color: colors.muted }]}>
            {t("stitch.coach.guide.startPosition")}
          </AivoText>
          <AivoText style={[styles.cueText, { color: colors.ink }]}>
            {t(startCueKey(guide))}
          </AivoText>
        </View>
      </View>

      <View style={styles.cue}>
        <Ionicons color={colors.brand} name="arrow-down-circle" size={18} />
        <View style={styles.cueBody}>
          <AivoText style={[styles.cueTitle, { color: colors.muted }]}>
            {t("stitch.coach.guide.bottomPosition")}
          </AivoText>
          <AivoText style={[styles.cueText, { color: colors.ink }]}>
            {t(bottomCueKey(guide))}
          </AivoText>
        </View>
      </View>
    </View>
  );
}

/**
 * The mistakes section of the guide.
 *
 * The mistakes are exactly the ones the coach corrects, because they come
 * from the rules of the exercise. When the server has read them, they carry
 * their body, so the reader knows what the mistake costs. When the server
 * has no guide, the section falls back to the titles of the catalogue.
 */
export function ExerciseMistakesSection({
  guide,
  mistakes,
  locale,
}: {
  /** The guide of the exercise, as the catalogue of the product stores it. */
  guide: ExerciseGuide;
  /** The mistakes the server read, when it has a guide for the exercise. */
  mistakes: readonly ExerciseGuideMistake[];
  /** The language of the reader. */
  locale: Locale;
}) {
  const { t } = useLocale();
  const colors = useGuideColors();

  if (mistakes.length === 0 && guide.mistakeCueIds.length === 0) {
    return null;
  }

  return (
    <View style={styles.section} testID="exercise-guide-mistakes">
      <View style={styles.mistakeHeader}>
        <View style={styles.mistakeHeaderTitle}>
          <View style={[styles.dot, { backgroundColor: colors.danger }]} />
          <AivoText style={[styles.eyebrow, { color: colors.danger }]}>
            {t("stitch.coach.guide.mistakesTitle")}
          </AivoText>
        </View>

        <AivoText style={[styles.mistakeHint, { color: colors.muted }]}>
          {t("stitch.coach.guide.mistakesHint")}
        </AivoText>
      </View>

      {mistakes.length > 0
        ? mistakes.map((mistake) => (
            <View key={mistake.id} style={styles.mistake}>
              <Ionicons color={colors.danger} name="warning" size={16} />

              <View style={styles.mistakeBody}>
                <AivoText style={[styles.mistakeTitle, { color: colors.ink }]}>
                  {copyText(locale, mistake.title)}
                </AivoText>
                <AivoText style={[styles.mistakeText, { color: colors.muted }]}>
                  {copyText(locale, mistake.body)}
                </AivoText>
              </View>
            </View>
          ))
        : guide.mistakeCueIds.map((mistakeId) => (
            <View key={mistakeId} style={styles.mistake}>
              <Ionicons color={colors.danger} name="alert-circle" size={18} />
              <AivoText style={[styles.mistakeText, { color: colors.ink }]}>
                {t(mistakeCueKey(mistakeId))}
              </AivoText>
            </View>
          ))}
    </View>
  );
}

/**
 * The banner of the voice of the coach.
 *
 * The banner tells the user how to hear the coach while they train.
 */
export function ExerciseAudioCueBanner() {
  const { t } = useLocale();
  const colors = useGuideColors();

  return (
    <View
      style={[styles.audio, { backgroundColor: colors.surfaceLow }]}
      testID="exercise-guide-audio"
    >
      <Ionicons color={colors.brand} name="headset" size={20} />
      <AivoText style={[styles.audioText, { color: colors.muted }]}>
        {t("stitch.coach.guide.audioCue")}
      </AivoText>
    </View>
  );
}

/**
 * The styles of the sections of the guide.
 */
const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  lead: {
    ...Typography.subheading,
    fontWeight: "700",
  },
  step: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumber: {
    ...Typography.caption,
    fontWeight: "700",
  },
  stepText: {
    ...Typography.small,
    flex: 1,
  },
  viewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: CoachRadius.md,
    padding: CoachSpacing.md,
    marginTop: 4,
  },
  viewText: {
    ...Typography.caption,
    flex: 1,
  },
  cue: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  cueBody: {
    flex: 1,
    gap: 2,
  },
  cueTitle: {
    ...Typography.caption,
    textTransform: "uppercase",
  },
  cueText: {
    ...Typography.body,
  },
  mistakeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  mistakeHeaderTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  mistakeHint: {
    ...Typography.caption,
  },
  mistake: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  mistakeBody: {
    flex: 1,
    gap: 2,
  },
  mistakeTitle: {
    ...Typography.small,
    fontWeight: "700",
    lineHeight: 20,
  },
  mistakeText: {
    ...Typography.caption,
    flex: 1,
    lineHeight: 18,
  },
  audio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: CoachRadius.md,
    padding: CoachSpacing.md,
  },
  audioText: {
    ...Typography.caption,
    flex: 1,
    lineHeight: 18,
  },
});
