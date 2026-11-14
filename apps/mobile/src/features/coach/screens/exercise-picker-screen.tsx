import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ExerciseId } from "@aivo/types";

import { CoachRadius, CoachSpacing, useCoachColors } from "../theme";

/**
 * The exercises the coach can track.
 *
 * The list is short on purpose: the coach works with the movements it can
 * measure reliably, and a longer list would slow the user down.
 */
const EXERCISES: { id: ExerciseId; name: string; hint: string }[] = [
  {
    id: "SQUAT",
    name: "Squat",
    hint: "Đặt camera sang bên hông",
  },
  {
    id: "LUNGE",
    name: "Lunge",
    hint: "Đặt camera sang bên hông",
  },
  {
    id: "PUSH_UP",
    name: "Push-up",
    hint: "Đặt camera sang bên hông",
  },
  {
    id: "BICEP_CURL",
    name: "Curl tay",
    hint: "Đặt camera chính diện",
  },
  {
    id: "SHOULDER_PRESS",
    name: "Nút cỏ vai",
    hint: "Đặt camera chính diện",
  },
  {
    id: "PLANK",
    name: "Plank",
    hint: "Đặt camera sang bên hông",
  },
];

/**
 * The screen that lets the user choose the exercise.
 */
export function ExercisePickerScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: "Chọn bài tập" }} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + CoachSpacing.xxl },
        ]}
      >
        <Text style={[styles.eyebrow, { color: colors.muted }]}>BUỔI TẬP</Text>
        <Text style={[styles.title, { color: colors.ink }]}>
          Bạn muốn tập gì?
        </Text>

        {EXERCISES.map((exercise) => {
          return (
            <Pressable
              key={exercise.id}
              accessibilityRole="button"
              accessibilityLabel={`Chọn ${exercise.name}`}
              accessibilityHint={exercise.hint}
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
                <Ionicons name="body" size={22} color={colors.forest} />
              </View>

              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, { color: colors.ink }]}>
                  {exercise.name}
                </Text>
                <Text style={[styles.cardHint, { color: colors.muted }]}>
                  {exercise.hint}
                </Text>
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
    fontSize: 13,
  },
});