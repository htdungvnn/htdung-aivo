import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";

import { CoachReadinessBadge } from "../components/coach-readiness-badge";
import { CoachSuggestions } from "../components/coach-suggestions";
import { ExercisePickerList } from "../components/exercise-picker-list";
import { useCoachReadiness } from "../hooks/use-coach-readiness";

/**
 * The "Tập luyện" view of the Plan.
 *
 * The view answers one question: what do you want to train? The list of the
 * exercises is read from the catalogue of `@aivo/coach-content`, so a new
 * exercise shows up without anyone touching the screen.
 *
 * The badge of the header carries the readiness of the body, which the
 * engine of the server calculated. The design shows a static "AI Sẵn sàng":
 * the app shows what it knows, so the badge never promises a readiness AIVO
 * has not measured.
 *
 * The history of the sessions stays reachable from here, so the route of the
 * log is never orphaned.
 *
 * The view carries no scroll view of its own: the page of the Plan owns the
 * scroll, so a phone never scrolls two lists at the same time.
 */
export function WorkoutPickerView() {
  const colors = useForestColors();
  const router = useRouter();
  const { t } = useLocale();
  const { bodyState } = useCoachReadiness();

  return (
    <View style={styles.root} testID="plan-workout-view">
      {/*
        The header of the view.

        The eyebrow names the kind of screen and the title asks the question
        the list below answers.
      */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("stitch.workout.eyebrow")}
          </AivoText>

          <AivoText style={[styles.title, { color: colors.ink }]}>
            {t("stitch.workout.question")}
          </AivoText>
        </View>

        <CoachReadinessBadge readiness={bodyState?.readiness ?? null} />
      </View>

      <ExercisePickerList testID="plan-workout-list" />

      {/*
        The suggestions of the coach.

        The suggestions come from the deterministic rules of the server, so
        they answer the question the design does not ask: they say what the
        state of the body recommends today.
      */}
      <CoachSuggestions testID="plan-workout-suggestions" />

      {/*
        The history of the sessions.

        The design does not carry it, but the log of the sessions is a
        destination of the app: it stays one tap away under the list.
      */}
      <Pressable
        accessibilityLabel={t("stitch.workout.history")}
        accessibilityRole="button"
        onPress={() => router.push("/plan/workout/history")}
        style={({ pressed }) => [
          styles.history,
          { backgroundColor: colors.surface, borderColor: colors.line },
          pressed ? styles.pressed : null,
        ]}
        testID="plan-workout-history"
      >
        <Ionicons color={colors.brand} name="time-outline" size={18} />

        <AivoText style={[styles.historyLabel, { color: colors.ink }]}>
          {t("stitch.workout.history")}
        </AivoText>

        <Ionicons color={colors.muted} name="chevron-forward" size={18} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: ForestSpacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ForestSpacing.md,
  },
  headerText: {
    flex: 1,
    gap: ForestSpacing.xs,
    minWidth: 0,
  },
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  title: {
    ...Typography.heading,
  },
  history: {
    flexDirection: "row",
    alignItems: "center",
    gap: ForestSpacing.md,
    minHeight: 52,
    padding: ForestSpacing.md,
    borderRadius: ForestRadius.md,
    borderWidth: 1,
  },
  historyLabel: {
    ...Typography.body,
    fontWeight: "600",
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
