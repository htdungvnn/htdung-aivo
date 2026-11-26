import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  cameraFacingOfExercise,
  EXERCISE_CATALOGUE,
  guideOf,
  type MuscleFamily,
} from "@aivo/coach-content";
import type { TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { cameraCueKey } from "../guide-view-model";
import { useCoachColors } from "../theme";
import { CoachSpacing, CoachRadius } from "../scale";

/**
 * The families the filter of the screen knows.
 *
 * The families are the ones of the catalogue of `@aivo/coach-content`, so a
 * filter can never contradict the exercises it filters.
 */
const FILTERS: {
  id: MuscleFamily | "ALL";
  labelKey: TranslationKey;
}[] = [
  { id: "ALL", labelKey: "stitch.coach.filters.all" },
  { id: "LOWER_BODY", labelKey: "stitch.coach.filters.lower" },
  { id: "UPPER_BODY", labelKey: "stitch.coach.filters.upper" },
  { id: "CORE", labelKey: "stitch.coach.filters.core" },
];

/**
 * The screen that lets the user choose the exercise.
 *
 * Every exercise carries the camera it needs, so the user knows where to put
 * the phone before the session starts. The guide of the exercise is one tap
 * away: it shows the setup of the camera and the movement itself.
 *
 * The filter of the family is read from the catalogue, so the chip never
 * hides an exercise of another family.
 */
export function ExercisePickerScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const [filter, setFilter] = useState<MuscleFamily | "ALL">("ALL");

  /**
   * The exercises the filter shows.
   *
   * The list is read from the catalogue, so a new exercise shows up here
   * without anyone touching the screen.
   */
  const exercises = useMemo(() => {
    const all = Object.values(EXERCISE_CATALOGUE).map((metadata) => ({
      id: metadata.exerciseId,
      nameKey: metadata.nameKey,
      families: metadata.families,
    }));

    if (filter === "ALL") {
      return all;
    }

    return all.filter((exercise) => exercise.families.includes(filter));
  }, [filter]);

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

        {/*
          The filter of the family.

          The chips are the families of the catalogue, so the list under them
          always shows the exercises of the family the user chose.
        */}
        <View
          accessibilityLabel={t("stitch.coach.filtersLabel")}
          style={styles.filters}
          testID="exercise-picker-filters"
        >
          {FILTERS.map((candidate) => {
            const active = candidate.id === filter;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={candidate.id}
                onPress={() => setFilter(candidate.id)}
                style={({ pressed }) => [
                  styles.filter,
                  {
                    backgroundColor: active ? colors.brand : colors.surface,
                    borderColor: active ? colors.brand : colors.line,
                  },
                  pressed ? styles.pressed : null,
                ]}
                testID={`exercise-picker-filter-${candidate.id}`}
              >
                <AivoText
                  style={[
                    styles.filterText,
                    { color: active ? colors.onBrand : colors.muted },
                  ]}
                >
                  {t(candidate.labelKey)}
                </AivoText>
              </Pressable>
            );
          })}
        </View>

        {exercises.map((exercise) => {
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
                  {t("stitch.coach.viewGuide")}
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
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: CoachSpacing.sm,
  },
  filter: {
    borderRadius: CoachRadius.pill,
    borderWidth: 1,
    paddingHorizontal: CoachSpacing.md,
    paddingVertical: CoachSpacing.sm,
    minHeight: 36,
    justifyContent: "center",
  },
  filterText: {
    ...Typography.caption,
    fontWeight: "600",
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
