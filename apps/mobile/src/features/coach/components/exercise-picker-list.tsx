import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { EXERCISE_CATALOGUE, type MuscleFamily } from "@aivo/coach-content";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";

import { ExerciseCard } from "./exercise-card";
import { ExerciseFilterChips } from "./exercise-filter-chips";

/**
 * The list of the exercises of the coach.
 *
 * The list is read from the catalogue of `@aivo/coach-content`, so a new
 * exercise shows up without anyone touching the screen, and the filter of
 * the family can never contradict the exercises it filters.
 *
 * The list is shared by the "Tập luyện" tab of the Plan page and the
 * picker that is pushed on the stack, so the two never drift apart.
 *
 * The list carries no scroll view of its own: the page that owns it owns
 * the scroll, so a phone never has to scroll two lists at the same time.
 */
export function ExercisePickerList({ testID }: { testID?: string }) {
  const colors = useForestColors();
  const router = useRouter();
  const { t } = useLocale();
  const [filter, setFilter] = useState<MuscleFamily | "ALL">("ALL");

  const exercises = useMemo(() => {
    const all = Object.values(EXERCISE_CATALOGUE).map((metadata) => ({
      id: metadata.exerciseId,
      families: metadata.families,
    }));

    if (filter === "ALL") {
      return all;
    }

    return all.filter((exercise) => exercise.families.includes(filter));
  }, [filter]);

  return (
    <View style={styles.root} testID={testID}>
      <ExerciseFilterChips
        onChange={setFilter}
        testID="exercise-filter-chips"
        value={filter}
      />

      {exercises.length === 0 ? (
        <View
          style={[styles.empty, { backgroundColor: colors.surface }]}
          testID="exercise-picker-empty"
        >
          <AivoText style={[styles.emptyText, { color: colors.muted }]}>
            {t("stitch.workout.empty")}
          </AivoText>
        </View>
      ) : (
        exercises.map((exercise) => (
          <ExerciseCard
            exerciseId={exercise.id}
            key={exercise.id}
            onOpenGuide={() =>
              router.push({
                pathname: "/plan/workout/exercise/guide",
                params: { exercise: exercise.id },
              })
            }
            onPress={() =>
              router.push({
                pathname: "/plan/workout/session",
                params: { exercise: exercise.id },
              })
            }
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: ForestSpacing.sm,
  },
  empty: {
    borderRadius: ForestRadius.md,
    padding: ForestSpacing.lg,
  },
  emptyText: {
    ...Typography.small,
  },
});
