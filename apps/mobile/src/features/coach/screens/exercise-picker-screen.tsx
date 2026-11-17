import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { cameraFacingOfExercise, guideOf } from "@aivo/coach-content";
import type { ExerciseId } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { cameraCueKey } from "../guide-view-model";
import { useCoachColors } from "../theme";
import { CoachSpacing, CoachRadius } from "../scale";

/**
 * The exercises the coach can track.
 *
 * The list is short on purpose: the coach works with the movements it can
 * measure reliably, and a longer list would slow the user down.
 *
 * The names and the hints live in the dictionary of AIVO, so the English
 * locale shows the same screen in the language of the visitor.
 */
const EXERCISES: {
  id: ExerciseId;
  nameKey: TranslationKey;
}[] = [
  { id: "SQUAT", nameKey: "coach.exercise.SQUAT.name" },
  { id: "LUNGE", nameKey: "coach.exercise.LUNGE.name" },
  { id: "PUSH_UP", nameKey: "coach.exercise.PUSH_UP.name" },
  { id: "BICEP_CURL", nameKey: "coach.exercise.BICEP_CURL.name" },
  { id: "SHOULDER_PRESS", nameKey: "coach.exercise.SHOULDER_PRESS.name" },
  { id: "PLANK", nameKey: "coach.exercise.PLANK.name" },
];

/**
 * The screen that lets the user choose the exercise.
 *
 * Every exercise carries the camera it needs, so the user knows where to put
 * the phone before the session starts. The guide of the exercise is one tap
 * away: it shows the setup of the camera and the movement itself.
 */
export function ExercisePickerScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: t("coach.exercise.pickerTitle") }} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + CoachSpacing.lg,
            paddingBottom: insets.bottom + CoachSpacing.xxl,
          },
        ]}
      >
        <ScreenHeader
          eyebrow={t("coach.exercise.pickerEyebrow")}
          title={t("coach.exercise.pickerQuestion")}
        />

        {EXERCISES.map((exercise) => {
          const name = t(exercise.nameKey);
          const guide = guideOf(exercise.id);
          const camera = cameraFacingOfExercise(exercise.id);
          const cameraHint = guide ? t(cameraCueKey(guide)) : "";

          return (
            <View
              key={exercise.id}
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.line,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("coach.exercise.pickerAccessibility", {
                  name,
                })}
                accessibilityHint={cameraHint}
                onPress={() =>
                  router.push({
                    pathname: "/plan/workout/session",
                    params: { exercise: exercise.id },
                  })
                }
                style={({ pressed }) => [
                  styles.row,
                  pressed ? styles.pressed : null,
                ]}
                testID={`exercise-picker-${exercise.id}`}
              >
                <View style={[styles.icon, { backgroundColor: colors.mist }]}>
                  <Ionicons name="body" size={22} color={colors.brand} />
                </View>

                <View style={styles.cardBody}>
                  <AivoText style={[styles.cardTitle, { color: colors.ink }]}>
                    {name}
                  </AivoText>

                  {/*
                    The camera the exercise needs. The hint comes from the
                    profile of the exercise, so it can never contradict the
                    camera the session opens.
                  */}
                  <View style={styles.cameraRow}>
                    <Ionicons
                      color={colors.muted}
                      name={
                        camera === "front"
                          ? "videocam-outline"
                          : "phone-portrait-outline"
                      }
                      size={14}
                    />
                    <AivoText style={[styles.cardHint, { color: colors.muted }]}>
                      {cameraHint}
                    </AivoText>
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </Pressable>

              {/*
                The guide of the movement: the setup of the camera and the
                form of the exercise.
              */}
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/plan/workout/exercise/guide",
                    params: { exercise: exercise.id },
                  })
                }
                style={({ pressed }) => [
                  styles.guide,
                  { borderTopColor: colors.line },
                  pressed ? styles.pressed : null,
                ]}
                testID={`exercise-picker-guide-${exercise.id}`}
              >
                <Ionicons color={colors.brand} name="book-outline" size={16} />
                <AivoText style={[styles.guideText, { color: colors.brand }]}>
                  {t("coach.guide.open")}
                </AivoText>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: CoachSpacing.xl,
    gap: CoachSpacing.md,
  },
  card: {
    borderRadius: CoachRadius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.md,
    padding: CoachSpacing.lg,
    minHeight: 72,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: CoachRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    gap: CoachSpacing.xs,
  },
  cardTitle: {
    ...Typography.body,
    fontWeight: "600",
  },
  cameraRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardHint: {
    ...Typography.small,
    flex: 1,
  },
  guide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    borderTopWidth: 1,
  },
  guideText: {
    ...Typography.body,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.6,
  },
});
