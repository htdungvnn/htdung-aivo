import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { cameraSetupOf, guideOf } from "@aivo/coach-content";
import type { ExerciseId } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import {
  ExerciseAudioCueBanner,
  ExerciseCameraSection,
  ExerciseMistakesSection,
  ExerciseTechniqueSection,
} from "../components/exercise-guide-card";
import { ExerciseAnatomySection } from "../components/exercise-anatomy-card";
import {
  ExerciseCameraSummarySection,
  ExercisePhasesSection,
} from "../components/exercise-phases-card";
import { cameraViewKey } from "../guide-view-model";
import { useExerciseGuide } from "../hooks/use-exercise-guide";
import { useGuideColors } from "../guide-theme";
import { CoachRadius, CoachSpacing } from "../scale";

/**
 * The two tabs of the guide.
 *
 * The tabs split the guide in the two questions the user has before a
 * session: where does the phone go, and how does the movement look.
 */
const TABS: {
  id: "camera" | "technique";
  labelKey: TranslationKey;
  icon: "videocam-outline" | "barbell-outline";
}[] = [
  { id: "camera", labelKey: "stitch.coach.guide.cameraTab", icon: "videocam-outline" },
  { id: "technique", labelKey: "stitch.coach.guide.techniqueTab", icon: "barbell-outline" },
];

/**
 * The screen of the guide of an exercise.
 *
 * The screen answers the two questions a user has before a session: how do I
 * put the phone, and how does the movement look.
 *
 * The guide comes from the server: the picture of the anatomy lives in R2 and
 * the text of the phases lives in the catalogue of the product, in D1. When
 * the server has no guide for the exercise, the screen falls back to the
 * profile of the exercise of the catalogue of the package, so the guide is
 * never empty.
 */
export function ExerciseGuideScreen() {
  const insets = useSafeAreaInsets();
  const colors = useGuideColors();
  const router = useRouter();
  const { locale, t } = useLocale();
  const { exercise } = useLocalSearchParams<{ exercise?: string }>();
  const [tab, setTab] = useState<"camera" | "technique">("technique");

  const exerciseId = (exercise ?? "SQUAT") as ExerciseId;
  const { guide: remoteGuide } = useExerciseGuide(exerciseId);
  const guide = guideOf(exerciseId);
  const setup = cameraSetupOf(exerciseId);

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
  const angle = remoteGuide?.cameraAngle ?? setup?.preferredCameraView ?? null;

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
        {/*
          The header of the guide.

          The eyebrow names the kind of screen, the title names the exercise
          and the badge names the camera the exercise is calibrated with, so
          the reader knows the angle before the first tap.
        */}
        <View style={styles.titleRow}>
          <View style={styles.titleBlock}>
            <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
              {t("stitch.coach.guide.title")}
            </AivoText>

            <AivoText style={[styles.title, { color: colors.ink }]}>{name}</AivoText>
          </View>

          {angle ? (
            <View
              style={[
                styles.cameraBadge,
                {
                  backgroundColor: colors.surfaceHigh,
                  borderColor: colors.brand,
                },
              ]}
              testID="exercise-guide-camera-badge"
            >
              <Ionicons color={colors.brand} name="videocam-outline" size={14} />
              <AivoText style={[styles.cameraBadgeText, { color: colors.brand }]}>
                {t("stitch.coach.guide.cameraBadge", {
                  view: t(cameraViewKey(angle)),
                })}
              </AivoText>
            </View>
          ) : null}
        </View>

        {/*
          The switch between the camera and the technique.

          The tabs show one section at a time: the guide is read before the
          session, not during it.
        */}
        <View
          style={[
            styles.tabs,
            {
              backgroundColor: colors.surfaceLow,
              borderColor: colors.line,
            },
          ]}
          testID="exercise-guide-tabs"
        >
          {TABS.map((candidate) => {
            const active = candidate.id === tab;

            return (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                key={candidate.id}
                onPress={() => setTab(candidate.id)}
                style={({ pressed }) => [
                  styles.tab,
                  {
                    backgroundColor: active
                      ? colors.brandSurface
                      : "transparent",
                  },
                  pressed ? styles.pressed : null,
                ]}
                testID={`exercise-guide-tab-${candidate.id}`}
              >
                <Ionicons
                  color={active ? colors.onBrand : colors.muted}
                  name={candidate.icon}
                  size={16}
                />
                <AivoText
                  style={[
                    styles.tabText,
                    { color: active ? colors.onBrand : colors.muted },
                  ]}
                >
                  {t(candidate.labelKey)}
                </AivoText>
              </Pressable>
            );
          })}
        </View>

        {/*
          The anatomy of the exercise.

          The picture is the same for every user, so it is loaded from the
          public address of R2 and the shares of the muscles come from the
          server.
        */}
        {remoteGuide ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.line },
            ]}
          >
            <ExerciseAnatomySection
              anatomy={remoteGuide.anatomy}
              exerciseName={name}
              targetMuscles={remoteGuide.targetMuscles}
            />
          </View>
        ) : null}

        {tab === "camera" ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.line },
            ]}
          >
            {/*
              The summary of the setup comes from the catalogue of the
              product when the server has one. The steps of the setup come
              from the profile of the exercise, so they are always shown.
            */}
            <ExerciseCameraSummarySection
              camera={remoteGuide?.camera ?? null}
              locale={locale}
            />

            <ExerciseCameraSection
              cameraView={angle}
              guide={guide}
            />
          </View>
        ) : (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.line },
            ]}
          >
            {/*
              The phases of the movement come from the catalogue of the
              product. When the exercise has no phases stored, the screen
              falls back to the start and the bottom position of the profile
              of the exercise.
            */}
            {remoteGuide && remoteGuide.phases.length > 0 ? (
              <ExercisePhasesSection
                locale={locale}
                phases={remoteGuide.phases}
              />
            ) : (
              <ExerciseTechniqueSection exerciseName={name} guide={guide} />
            )}
          </View>
        )}

        {/*
          The mistakes the coach corrects.

          They are shown on both tabs: the user must know them before the
          session, not after a mistake.
        */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.dangerSurface,
              borderColor: colors.dangerLine,
            },
          ]}
        >
          <ExerciseMistakesSection
            guide={guide}
            locale={locale}
            mistakes={remoteGuide?.mistakes ?? []}
          />
        </View>

        <ExerciseAudioCueBanner />

        {/*
          The action that starts the session.

          The button is fixed at the bottom of the screen, the way the design
          of the Stitch project draws it.
        */}
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: "/plan/workout/session",
              params: { exercise: exerciseId },
            })
          }
          style={({ pressed }) => [
            styles.start,
            { backgroundColor: colors.brandSurface },
            pressed ? styles.pressed : null,
          ]}
          testID="exercise-guide-start"
        >
          <Ionicons color={colors.onBrand} name="videocam" size={18} />
          <AivoText style={[styles.startText, { color: colors.onBrand }]}>
            {t("stitch.coach.guide.start")}
          </AivoText>
          <Ionicons color={colors.onBrand} name="arrow-forward" size={18} />
        </Pressable>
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
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: CoachSpacing.md,
  },
  titleBlock: {
    flex: 1,
    gap: CoachSpacing.xs,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  title: {
    ...Typography.title,
  },
  tabs: {
    flexDirection: "row",
    borderRadius: CoachRadius.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: CoachSpacing.sm,
    borderRadius: CoachRadius.md,
    minHeight: 40,
  },
  tabText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  cameraBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderRadius: CoachRadius.md,
    borderWidth: 1,
    paddingHorizontal: CoachSpacing.sm,
    paddingVertical: 4,
  },
  cameraBadgeText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  card: {
    borderRadius: CoachRadius.xl,
    borderWidth: 1,
    padding: CoachSpacing.lg,
    gap: CoachSpacing.lg,
  },
  start: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: CoachRadius.lg,
    paddingVertical: CoachSpacing.md,
    paddingHorizontal: CoachSpacing.lg,
    minHeight: 52,
  },
  startText: {
    ...Typography.body,
    fontWeight: "800",
  },
  pressed: {
    opacity: 0.7,
  },
});
