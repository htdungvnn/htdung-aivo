import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import type { ExerciseAnatomy, ExerciseMuscleTarget } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import { paletteFor } from "@aivo/theme";

import { muscleCueKey, muscleLatinCueKey } from "../guide-view-model";
import { CoachRadius, CoachSpacing } from "../scale";

/**
 * The anatomy section of the guide.
 *
 * The section shows the picture of the anatomy of the exercise and the
 * muscle groups it trains, with the share of the exercise on each of them.
 *
 * The picture lives in R2 and its address is public, because the picture is
 * the same for every user. The shares come from the server, which derives
 * them from the catalogue of the exercises, so the client never computes a
 * number of the guide.
 */
export function ExerciseAnatomySection({
  anatomy,
  targetMuscles,
  exerciseName,
}: {
  /** The picture of the anatomy, when the exercise has one. */
  anatomy: ExerciseAnatomy | null;
  /** The muscle groups the exercise trains. */
  targetMuscles: readonly ExerciseMuscleTarget[];
  /** The name of the exercise, shown in the subtitle. */
  exerciseName: string;
}) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const [failed, setFailed] = useState(false);

  return (
    <View style={styles.section} testID="exercise-guide-anatomy">
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <View style={[styles.dot, { backgroundColor: colors.brand }]} />
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("coach.guide.anatomy.title")}
          </AivoText>
        </View>

        <AivoText style={[styles.subtitle, { color: colors.muted }]}>
          {t("coach.guide.anatomy.subtitle", { exercise: exerciseName })}
        </AivoText>
      </View>

      <View
        style={[
          styles.picture,
          { backgroundColor: colors.mist, borderColor: colors.line },
        ]}
      >
        {anatomy && !failed ? (
          <Image
            accessibilityLabel={t("coach.guide.anatomy.title")}
            contentFit="cover"
            onError={() => setFailed(true)}
            source={{ uri: anatomy.url }}
            style={styles.image}
            testID="exercise-guide-anatomy-image"
            transition={200}
          />
        ) : (
          <View style={styles.imageFallback} testID="exercise-guide-anatomy-fallback">
            <Ionicons color={colors.muted} name="body-outline" size={28} />
            <AivoText style={[styles.fallbackText, { color: colors.muted }]}>
              {t("coach.guide.anatomy.failed")}
            </AivoText>
          </View>
        )}

        {/*
          The badge of the picture.

          It names the engine that mapped the muscles, so the reader knows the
          picture is not a decoration: it is the result of the mapping of the
          catalogue.
        */}
        <View
          style={[
            styles.badge,
            { backgroundColor: colors.canvas, borderColor: colors.line },
          ]}
        >
          <Ionicons color={colors.brand} name="sparkles" size={10} />
          <AivoText style={[styles.badgeText, { color: colors.brand }]}>
            {t("coach.guide.anatomy.badge")}
          </AivoText>
        </View>
      </View>

      {/*
        The muscles the exercise trains.

        The share of a muscle is a relative weight, so the shares of the list
        always add up to one hundred percent.
      */}
      {targetMuscles.length > 0 ? (
        <View style={styles.muscles}>
          {targetMuscles.map((muscle, index) => (
            <View
              key={muscle.muscleGroup}
              style={[
                styles.muscle,
                {
                  backgroundColor:
                    index === 0 ? colors.brandSurface : colors.mist,
                  borderColor: index === 0 ? colors.brand : colors.line,
                },
              ]}
              testID={`exercise-guide-muscle-${muscle.muscleGroup}`}
            >
              <AivoText style={[styles.muscleShare, { color: colors.brand }]}>
                {t("coach.guide.anatomy.share", {
                  percent: Math.round(muscle.share * 100),
                })}
              </AivoText>

              <AivoText style={[styles.muscleName, { color: colors.ink }]}>
                {t(muscleCueKey(muscle.muscleGroup))}
              </AivoText>

              <AivoText style={[styles.muscleLatin, { color: colors.muted }]}>
                {t(muscleLatinCueKey(muscle.muscleGroup))}
              </AivoText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: CoachSpacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: CoachSpacing.sm,
  },
  headerTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  subtitle: {
    ...Typography.caption,
  },
  picture: {
    aspectRatio: 16 / 9,
    borderRadius: CoachRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: CoachSpacing.xs,
    padding: CoachSpacing.md,
  },
  fallbackText: {
    ...Typography.caption,
    textAlign: "center",
  },
  badge: {
    position: "absolute",
    bottom: CoachSpacing.xs,
    left: CoachSpacing.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: CoachRadius.xs,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  muscles: {
    flexDirection: "row",
    gap: CoachSpacing.xs,
  },
  muscle: {
    flex: 1,
    borderRadius: CoachRadius.md,
    borderWidth: 1,
    paddingVertical: CoachSpacing.sm,
    paddingHorizontal: CoachSpacing.xs,
    alignItems: "center",
    gap: 2,
  },
  muscleShare: {
    ...Typography.caption,
    fontWeight: "800",
  },
  muscleName: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  muscleLatin: {
    fontSize: 9,
    textAlign: "center",
  },
});
