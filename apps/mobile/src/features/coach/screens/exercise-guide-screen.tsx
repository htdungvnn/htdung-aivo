import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams } from "expo-router";
import { guideOf } from "@aivo/coach-content";
import type { ExerciseId } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

import { ScreenHeader } from "@/components/screen-header";
import { useLocale } from "@/features/settings/locale-provider";

import { ExerciseGuideCard } from "../components/exercise-guide-card";
import { useCoachColors } from "../theme";
import { CoachRadius, CoachSpacing } from "../scale";

/**
 * The screen of the guide of an exercise.
 *
 * The screen answers the two questions a user has before a session: how do I
 * put the phone, and how does the movement look. The guide comes from the
 * profile of the exercise, so the screen never describes a movement the coach
 * does not measure.
 */
export function ExerciseGuideScreen() {
  const insets = useSafeAreaInsets();
  const colors = useCoachColors();
  const { t } = useLocale();
  const { exercise } = useLocalSearchParams<{ exercise?: string }>();

  const exerciseId = (exercise ?? "SQUAT") as ExerciseId;
  const guide = guideOf(exerciseId);

  if (!guide) {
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
        </ScrollView>
      </View>
    );
  }

  const name = t(`coach.exercise.${exerciseId}.name` as TranslationKey);

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: name }} />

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
          eyebrow={t("coach.guide.formTitle")}
          title={name}
        />

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.line },
          ]}
        >
          <ExerciseGuideCard exerciseName={name} guide={guide} />
        </View>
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
    gap: CoachSpacing.lg,
  },
  card: {
    borderRadius: CoachRadius.xl,
    borderWidth: 1,
    padding: CoachSpacing.lg,
  },
});
