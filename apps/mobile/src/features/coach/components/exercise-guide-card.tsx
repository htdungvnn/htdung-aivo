import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CAMERA_SETUP_STEPS, type ExerciseGuide } from "@aivo/coach-content";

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
 * The guide of an exercise.
 *
 * The guide has three parts: how to set the camera up, how the movement
 * looks, and the mistakes the coach corrects. Every sentence comes from the
 * dictionary, so the guide reads the same in both languages.
 *
 * The component never tells the user what to do on its own: the ids of the
 * guide are the ids of the sentences of the dictionary.
 */
export function ExerciseGuideCard({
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
    <View style={styles.root} testID="exercise-guide">
      {/*
        The camera: where the phone goes and how far away it stands.
      */}
      <View
        style={[styles.section, { borderTopColor: colors.line }]}
        testID="exercise-guide-camera"
      >
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("coach.guide.cameraTitle")}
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
      </View>

      {/*
        The movement: the start position and the bottom position.
      */}
      <View
        style={[styles.section, { borderTopColor: colors.line }]}
        testID="exercise-guide-form"
      >
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("coach.guide.formTitle")}
        </AivoText>

        <AivoText style={[styles.lead, { color: colors.ink }]}>
          {exerciseName}
        </AivoText>

        <View style={styles.cue}>
          <Ionicons color={colors.brand} name="arrow-up-circle" size={18} />
          <View style={styles.cueBody}>
            <AivoText style={[styles.cueTitle, { color: colors.muted }]}>
              {t("coach.guide.startTitle")}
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
              {t("coach.guide.bottomTitle")}
            </AivoText>
            <AivoText style={[styles.cueText, { color: colors.ink }]}>
              {t(bottomCueKey(guide))}
            </AivoText>
          </View>
        </View>
      </View>

      {/*
        The mistakes: exactly the ones the coach corrects, because they come
        from the rules of the exercise.
      */}
      {guide.mistakeCueIds.length > 0 ? (
        <View
          style={[styles.section, { borderTopColor: colors.line }]}
          testID="exercise-guide-mistakes"
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("coach.guide.mistakesTitle")}
          </AivoText>

          {guide.mistakeCueIds.map((mistakeId) => (
            <View key={mistakeId} style={styles.mistake}>
              <Ionicons color={colors.danger} name="alert-circle" size={18} />
              <AivoText style={[styles.mistakeText, { color: colors.ink }]}>
                {t(mistakeCueKey(mistakeId))}
              </AivoText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 0,
  },
  section: {
    paddingTop: 16,
    borderTopWidth: 1,
    gap: 8,
  },
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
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
  mistake: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  mistakeText: {
    ...Typography.body,
    flex: 1,
  },
});
