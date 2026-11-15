import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ExerciseId } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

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
  hintKey: TranslationKey;
}[] = [
  {
    id: "SQUAT",
    nameKey: "coach.exercise.SQUAT.name",
    hintKey: "coach.exercise.hint.side",
  },
  {
    id: "LUNGE",
    nameKey: "coach.exercise.LUNGE.name",
    hintKey: "coach.exercise.hint.side",
  },
  {
    id: "PUSH_UP",
    nameKey: "coach.exercise.PUSH_UP.name",
    hintKey: "coach.exercise.hint.side",
  },
  {
    id: "BICEP_CURL",
    nameKey: "coach.exercise.BICEP_CURL.name",
    hintKey: "coach.exercise.hint.front",
  },
  {
    id: "SHOULDER_PRESS",
    nameKey: "coach.exercise.SHOULDER_PRESS.name",
    hintKey: "coach.exercise.hint.front",
  },
  {
    id: "PLANK",
    nameKey: "coach.exercise.PLANK.name",
    hintKey: "coach.exercise.hint.side",
  },
];

/**
 * The screen that lets the user choose the exercise.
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
          { paddingBottom: insets.bottom + CoachSpacing.xxl },
        ]}
      >
      <ScreenHeader
        description={t("coach.exercise.pickerEyebrow")}
        eyebrow={t("mobile.coach.title")}
        title={t("coach.exercise.pickerQuestion")}
      />

        {EXERCISES.map((exercise) => {
          const name = t(exercise.nameKey);
          const hint = t(exercise.hintKey);

          return (
            <Pressable
              key={exercise.id}
              accessibilityRole="button"
              accessibilityLabel={t("coach.exercise.pickerAccessibility", {
                name,
              })}
              accessibilityHint={hint}
              onPress={() =>
                router.push({
                  pathname: "/coach/session",
                  params: { exercise: exercise.id },
                })
              }
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.line,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[styles.icon, { backgroundColor: colors.mist }]}
              >
                <Ionicons name="body" size={22} color={colors.brand} />
              </View>

              <View style={styles.cardBody}>
                <AivoText style={[styles.cardTitle, { color: colors.ink }]}>
                  {name}
                </AivoText>
                <AivoText style={[styles.cardHint, { color: colors.muted }]}>
                  {hint}
                </AivoText>
              </View>

              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </Pressable>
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
  eyebrow: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.6,
    marginBottom: CoachSpacing.sm,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.md,
    padding: CoachSpacing.lg,
    borderRadius: CoachRadius.md,
    borderWidth: 1,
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
    fontSize: 16,
    fontWeight: "600",
  },
  cardHint: {
    fontSize: 14,
  },
});