import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { cameraFacingOfExercise, guideOf } from "@aivo/coach-content";
import type { ExerciseId } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";

import { EXERCISE_ICONS } from "../exercise-icons";

/**
 * The card of one exercise.
 *
 * The card carries the icon of the exercise, its name, the camera it needs
 * and the guide of the movement. The camera hint comes from the profile of
 * the exercise, so it can never contradict the camera the session opens.
 */
export function ExerciseCard({
  exerciseId,
  onPress,
  onOpenGuide,
}: {
  /** The exercise the card shows. */
  exerciseId: ExerciseId;
  /** What happens when the user picks the exercise. */
  onPress: () => void;
  /** What happens when the user opens the guide of the movement. */
  onOpenGuide: () => void;
}) {
  const colors = useForestColors();
  const { t } = useLocale();

  const name = t(`coach.exercise.${exerciseId}.name`);
  const camera = cameraFacingOfExercise(exerciseId);
  const cameraHint = camera === "front"
    ? t("stitch.workout.camera.front")
    : t("stitch.workout.camera.side");
  const hasGuide = guideOf(exerciseId) !== null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.line },
      ]}
      testID={`exercise-card-${exerciseId}`}
    >
      <View style={styles.head}>
        {/*
          The tile of the icon.

          The brand color is the tint of the tile, the way the design draws it,
          so the exercise reads at a glance without a picture.
        */}
        <View
          style={[styles.tile, { backgroundColor: colors.surfaceLow }]}
        >
          <Ionicons color={colors.brand} name={EXERCISE_ICONS[exerciseId]} size={24} />
        </View>

        <View style={styles.body}>
          <AivoText numberOfLines={1} style={[styles.name, { color: colors.ink }]}>
            {name}
          </AivoText>

          <View
            style={[styles.camera, { backgroundColor: colors.surfaceLow }]}
            testID={`exercise-card-camera-${exerciseId}`}
          >
            <Ionicons
              color={colors.brand}
              name={camera === "front" ? "videocam-outline" : "phone-portrait-outline"}
              size={14}
            />
            <AivoText
              numberOfLines={1}
              style={[styles.cameraText, { color: colors.muted }]}
            >
              {cameraHint}
            </AivoText>
          </View>
        </View>

        {/*
          The round button that opens the exercise.

          It is a button of its own, so the whole card is not the target: the
          guide below and the session here are two different intentions.
        */}
        <Pressable
          accessibilityLabel={t("coach.exercise.pickerAccessibility", { name })}
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [
            styles.open,
            { backgroundColor: colors.surfaceHigh },
            pressed ? styles.pressed : null,
          ]}
          testID={`exercise-card-open-${exerciseId}`}
        >
          <Ionicons color={colors.brand} name="chevron-forward" size={20} />
        </Pressable>
      </View>

      {/*
        The guide of the movement: the setup of the camera and the form of
        the exercise. It is the wide button of the design, and it wears the
        brand, never the accent: the accent marks one action per screen.
      */}
      {hasGuide ? (
        <Pressable
          accessibilityRole="button"
          onPress={onOpenGuide}
          style={({ pressed }) => [
            styles.guide,
            { backgroundColor: colors.surfaceLow },
            pressed ? styles.pressed : null,
          ]}
          testID={`exercise-card-guide-${exerciseId}`}
        >
          <Ionicons color={colors.brand} name="book-outline" size={16} />
          <AivoText style={[styles.guideText, { color: colors.brand }]}>
            {t("stitch.coach.viewGuide")}
          </AivoText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: ForestRadius.xl,
    borderWidth: 1,
    padding: ForestSpacing.lg,
    gap: ForestSpacing.sm,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: ForestSpacing.md,
  },
  tile: {
    width: 48,
    height: 48,
    borderRadius: ForestRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: ForestSpacing.xs,
    minWidth: 0,
  },
  name: {
    ...Typography.subheading,
  },
  camera: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    maxWidth: "100%",
    borderRadius: ForestRadius.pill,
    paddingHorizontal: ForestSpacing.sm,
    paddingVertical: 4,
  },
  cameraText: {
    ...Typography.caption,
    flexShrink: 1,
  },
  open: {
    width: 36,
    height: 36,
    borderRadius: ForestRadius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  guide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    borderRadius: ForestRadius.md,
    paddingVertical: ForestSpacing.sm,
    paddingHorizontal: ForestSpacing.md,
  },
  guideText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.7,
  },
});
