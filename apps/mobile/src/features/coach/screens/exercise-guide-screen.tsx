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
import { cameraViewKey } from "../guide-view-model";
import { useCoachColors } from "../theme";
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
 * put the phone, and how does the movement look. The guide comes from the
 * profile of the exercise, so the screen never describes a movement the coach
 * does not measure.
 */
export function ExerciseGuideScreen() {
  const insets = useSafeAreaInsets();
  const colors = useCoachColors();
  const router = useRouter();
  const { t } = useLocale();
  const { exercise } = useLocalSearchParams<{ exercise?: string }>();
  const [tab, setTab] = useState<"camera" | "technique">("camera");

  const exerciseId = (exercise ?? "SQUAT") as ExerciseId;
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
          description={t("stitch.coach.guide.title")}
          eyebrow={t("coach.guide.formTitle")}
          title={name}
        />

        {/*
          The camera the exercise needs.

          The badge carries the angle the exercise is calibrated with. It is
          read from the profile of the exercise, so the guide never claims a
          camera the coach does not track.
        */}
        {setup ? (
          <View
            style={[
              styles.cameraBadge,
              {
                backgroundColor: colors.mist,
                borderColor: colors.line,
              },
            ]}
            testID="exercise-guide-camera-badge"
          >
            <Ionicons color={colors.brand} name="videocam-outline" size={14} />
            <AivoText style={[styles.cameraBadgeText, { color: colors.brand }]}>
              {t("stitch.coach.guide.cameraBadge", {
                view: t(cameraViewKey(setup.preferredCameraView)),
              })}
            </AivoText>
          </View>
        ) : null}

        {/*
          The switch between the camera and the technique.

          The tabs show one section at a time: the guide is read before the
          session, not during it.
        */}
        <View style={styles.tabs} testID="exercise-guide-tabs">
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

        {tab === "camera" ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.line },
            ]}
          >
            <ExerciseCameraSection
              cameraView={setup?.preferredCameraView ?? null}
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
            <ExerciseTechniqueSection exerciseName={name} guide={guide} />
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
            { backgroundColor: colors.surface, borderColor: colors.line },
          ]}
        >
          <ExerciseMistakesSection guide={guide} />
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
  tabs: {
    flexDirection: "row",
    borderRadius: CoachRadius.lg,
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
