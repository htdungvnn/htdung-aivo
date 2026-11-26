import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CAMERA_SETUP_STEPS, type ExerciseGuide } from "@aivo/coach-content";
import type { CameraView } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import {
  bottomCueKey,
  cameraCueKey,
  cameraStepCueKey,
  mistakeCueKey,
  startCueKey,
} from "../guide-view-model";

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
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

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
          <View style={[styles.stepBadge, { backgroundColor: colors.mist }]}>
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
        <View style={[styles.viewCard, { backgroundColor: colors.mist }]}>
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
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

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
 * from the rules of the exercise.
 */
export function ExerciseMistakesSection({ guide }: { guide: ExerciseGuide }) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  if (guide.mistakeCueIds.length === 0) {
    return null;
  }

  return (
    <View style={styles.section} testID="exercise-guide-mistakes">
      <View style={styles.mistakeHeader}>
        <AivoText style={[styles.eyebrow, { color: colors.danger }]}>
          {t("stitch.coach.guide.mistakesTitle")}
        </AivoText>

        <AivoText style={[styles.mistakeHint, { color: colors.muted }]}>
          {t("stitch.coach.guide.mistakesHint")}
        </AivoText>
      </View>

      {guide.mistakeCueIds.map((mistakeId) => (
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
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      style={[styles.audio, { backgroundColor: colors.mist }]}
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
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  viewText: {
    ...Typography.caption,
    flex: 1,
  },
  distance: {
    ...Typography.caption,
    fontWeight: "700",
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
  mistakeHint: {
    ...Typography.caption,
  },
  mistake: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  mistakeText: {
    ...Typography.body,
    flex: 1,
  },
  audio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    padding: 12,
  },
  audioText: {
    ...Typography.caption,
    flex: 1,
    lineHeight: 18,
  },
});
