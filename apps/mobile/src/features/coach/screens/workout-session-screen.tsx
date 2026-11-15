import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";import { Ionicons } from "@expo/vector-icons";
import type { ExerciseId } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";
import {
  cameraFacingOfExercise,
  cameraFacingWarning,
  EXERCISE_PROFILES,
  type CameraFacingWarningId,
  type CoachCameraFacing,
} from "@aivo/coach-content";

import { AivoText } from "@/components/aivo-text";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useTabBarControl } from "@/features/navigation/tab-bar-context";
import { useLocale } from "@/features/settings/locale-provider";
import { uploadWorkoutSession } from "../api";
import { CameraSwitch } from "../components/camera-switch-control";
import { nextCameraFacing } from "../components/camera-switch";
import {
  detectorSkeletonOptions,
  type DetectorOverlayTheme,
} from "../components/detector-overlay";
import { RecordControl } from "../components/record-control";
import { useWorkout } from "../hooks/use-workout";
import { createSessionStore } from "../storage/session-store";
import type { DetectorResult, PoseTrackingEngine } from "../tracking/engine";
import { PoseCamera } from "../tracking/pose-camera";
import { createPoseEngine } from "../tracking/pose.engine";
import { createFeedbackSpeaker } from "../tracking/feedback-speaker";
import { createSessionRecorder } from "../tracking/recording";
import { setRecordedVideo } from "../tracking/recorded-video";
import { useVoicePreferences } from "../voice-provider";
import { useCoachColors } from "../theme";
import { CoachSpacing, CoachRadius } from "../scale";

/**
 * The screen of a live session.
 *
 * The screen is read at a glance: the number of repetitions is the biggest
 * thing on it, the body of the user is drawn over the camera so the coach
 * and the user look at the same thing, and the correction of the coach
 * appears where the user is looking.
 */
export function WorkoutSessionScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getToken } = useAuth();
  const { locale, t } = useLocale();
  const { preferences } = useVoicePreferences();
  const tabBar = useTabBarControl();

  const params = useLocalSearchParams<{ exercise?: string }>();
  const exerciseId = (params.exercise ?? "SQUAT") as ExerciseId;
  const profile = EXERCISE_PROFILES[exerciseId];

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreparing, setIsPreparing] = useState(true);
  const [recordingState, setRecordingState] = useState<
    "idle" | "recording" | "saving" | "ready" | "failed"
  >("idle");
  const [recordingStartedAt, setRecordingStartedAt] = useState<string | null>(null);
  /**
   * The camera that looks at the user.
   *
   * The camera opens on the angle the exercise was calibrated with, and the
   * user may turn the phone around at any moment.
   */
  const [cameraFacing, setCameraFacing] = useState<CoachCameraFacing>(() =>
    cameraFacingOfExercise(exerciseId),
  );
  const engineRef = useRef<PoseTrackingEngine | null>(null);
  const isTrackingRef = useRef(false);

  // The engine is created once: it owns the landmarks that flow from the
  // camera into the tracker.
  const engine = useMemo(() => createPoseEngine(), []);

  useEffect(() => {
    engineRef.current = engine;

    return () => {
      engineRef.current = null;
    };
  }, [engine]);

  /**
   * The tab bar leaves the screen while the session is on top.
   *
   * The session fills the screen with the camera, and the bar of the
   * destinations floats over the content on iOS 26. The button that starts
   * the tracking would sit under the bar, so the bar is hidden for as long
   * as the session is focused.
   */
  useFocusEffect(
    useCallback(() => {
      tabBar?.hide();

      return () => {
        tabBar?.show();
      };
    }, [tabBar]),
  );

  const store = useMemo(() => createSessionStore(), []);
  const recorder = useMemo(() => createSessionRecorder(), []);

  const speaker = useMemo(
    () =>
      createFeedbackSpeaker({
        ...preferences,
        locale: locale === "en" ? "en" : "vi",
      }),
    [locale, preferences],
  );

  const handleDetection = useCallback((result: DetectorResult) => {
    engineRef.current?.publish(result);
  }, []);

  const { state, start, stop } = useWorkout({
    exerciseId,
    engine,
    speaker,
    onComplete: async (upload) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setIsSaving(true);

      try {
        await uploadWorkoutSession(token, upload);
      } catch {
        // The session is stored on the device and uploaded later, so the
        // training of the user is never lost.
        await store.save({
          sessionId: upload.sessionId,
          upload,
          status: "pending_sync",
          attempts: 0,
          lastAttemptAt: null,
          createdAt: new Date().toISOString(),
          lastError: null,
        });
      } finally {
        setIsSaving(false);
      }
    },
  });

  const handleStart = useCallback(async () => {
    setError(null);

    try {
      isTrackingRef.current = true;

      await start();
    } catch {
      isTrackingRef.current = false;

      setError(t("coach.camera.unavailable"));
    }
  }, [start, t]);

  const handleStop = useCallback(async () => {
    isTrackingRef.current = false;

    // The camera writes the file after the user stops it. The screen waits
    // for the file, because the camera is torn down with the screen and a
    // file that was never written is a file that is lost.
    const uri = await recorder.waitForFile();

    if (uri) {
      setRecordedVideo(uri, recordingStartedAt);
    }

    await stop();
    router.replace("/plan/workout/summary");
  }, [recorder, recordingStartedAt, router, stop]);

  const handleToggleRecording = useCallback(() => {
    if (recorder.state === "recording") {
      recorder.stop();
      setRecordingState("saving");

      return;
    }

    if (recorder.state === "saving") {
      return;
    }

    recorder.start();
    setRecordingState("recording");
    setRecordingStartedAt(recorder.startedAt);
  }, [recorder]);

  const handleRecordingFinished = useCallback(
    (uri: string) => {
      recorder.finish(uri);
      setRecordingState("ready");
      setRecordedVideo(uri, recordingStartedAt);
    },
    [recorder, recordingStartedAt],
  );

  const handleToggleCamera = useCallback(() => {
    setCameraFacing((current) => nextCameraFacing(current));
  }, []);

  const overlayTheme = useMemo<DetectorOverlayTheme>(
    () => ({
      good: colors.accent,
      focus: colors.accentHover,
      warning: colors.danger,
      lineWidth: 4,
      jointRadius: 5,
    }),
    [colors.danger, colors.accent, colors.accentHover],
  );

  const skeleton = useMemo(
    () =>
      detectorSkeletonOptions(
        {
          exerciseId,
          activeRuleIds: state.activeRuleIds,
          isConfident: state.quality !== "LOW_CONFIDENCE",
        },
        overlayTheme,
      ),
    [exerciseId, overlayTheme, state.activeRuleIds, state.quality],
  );

  const isLowConfidence = state.quality === "LOW_CONFIDENCE";
  const isRecording = recordingState === "recording";
  const isSavingRecording = recordingState === "saving";

  /**
   * The guidance of the camera.
   *
   * The hint follows the camera that is open: the user is told where to put
   * the phone, not where the exercise would have preferred it.
   */
  const cameraHint =
    cameraFacing === "front"
      ? t("mobile.coach.cameraFrontHint")
      : t("mobile.coach.cameraSideHint");

  /**
   * The warning of a camera the exercise was not calibrated with.
   *
   * The user may always use the camera they want, but the coach says so
   * rather than correcting the user about something the angle made up.
   */
  const cameraWarningId = cameraFacingWarning(exerciseId, cameraFacing);
  const cameraWarning = cameraWarningId
    ? t(CAMERA_WARNING_KEYS[cameraWarningId])
    : null;

  const cameraSwitchLabel =
    cameraFacing === "front"
      ? t("mobile.coach.backCamera")
      : t("mobile.coach.frontCamera");

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: profile.exerciseId, headerShown: false }} />

      <PoseCamera
        cameraFacing={cameraFacing}
        onDetection={handleDetection}
        skeleton={skeleton}
        isRecording={isRecording}
        onRecordingFinished={handleRecordingFinished}
        onReady={() => {
          setIsPreparing(false);
        }}
        onPermissionDenied={() => {
          setIsPreparing(false);
          setError(t("coach.camera.permissionNeeded"));
        }}
        onError={() => {
          setIsPreparing(false);
          setError(t("coach.motion.failed"));
        }}
      />

      <View
        style={[
          styles.overlay,
          {
            paddingTop: insets.top + CoachSpacing.lg,
            paddingBottom: insets.bottom + CoachSpacing.xxl,
          },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <AivoText style={[styles.exerciseName, { color: "#FFFFFF" }]}>
              {exerciseLabel(exerciseId, t)}
            </AivoText>
            <AivoText style={[styles.hint, { color: "rgba(255,255,255,0.72)" }]}>
              {cameraHint}
            </AivoText>
          </View>

          <View style={styles.headerActions}>
            <CameraSwitch
              facing={cameraFacing}
              isEnabled={!isRecording && !isSavingRecording}
              label={cameraSwitchLabel}
              onPress={handleToggleCamera}
              colors={{
                muted: "rgba(255,255,255,0.72)",
                surface: "rgba(0,0,0,0.42)",
              }}
            />

            <RecordControl
              isRecording={isRecording}
              isSaving={isSavingRecording}
              isEnabled={state.isTracking && !isSavingRecording}
              label={t("mobile.coach.record")}
              stopLabel={t("mobile.coach.stopRecording")}
              startedAt={recordingStartedAt}
              onPress={handleToggleRecording}
              colors={{
                danger: colors.danger,
                muted: "rgba(255,255,255,0.72)",
              }}
            />
          </View>
        </View>

        {cameraWarning ? (
          <View style={styles.notice}>
            <Ionicons
              name="information-circle"
              size={14}
              color="rgba(255,255,255,0.72)"
            />
            <AivoText style={[styles.noticeText, { color: "rgba(255,255,255,0.72)" }]}>
              {cameraWarning}
            </AivoText>
          </View>
        ) : null}

        <View style={styles.disclosure}>
          <Ionicons name="lock-closed" size={12} color="rgba(255,255,255,0.6)" />
          <AivoText style={[styles.disclosureText, { color: "rgba(255,255,255,0.6)" }]}>
            {t("mobile.coach.recordDisclosure")}
          </AivoText>
        </View>

        <View style={styles.spacer} />

        {isLowConfidence ? (
          <View style={[styles.warning, { backgroundColor: colors.danger }]}>
            <Ionicons name="alert-circle" size={20} color="#FFFFFF" />
            <AivoText style={styles.warningText}>
              Hãy đưa toàn bộ cơ thể vào khung hình
            </AivoText>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.warning, { backgroundColor: colors.danger }]}>
            <Ionicons name="alert-circle" size={20} color="#FFFFFF" />
            <AivoText style={styles.warningText}>{error}</AivoText>
          </View>
        ) : null}

        <View style={[styles.countPanel, { backgroundColor: "rgba(0,0,0,0.42)" }]}>
          <AivoText style={styles.repCount}>{state.reps}</AivoText>
          <AivoText style={styles.repLabel}>REPS</AivoText>
        </View>

        <View style={styles.spacer} />

        <View style={styles.controls}>
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : state.isTracking ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("coach.session.end")}
              onPress={() => void handleStop()}
              style={({ pressed }) => [
                styles.stopButton,
                { backgroundColor: colors.danger, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Ionicons name="stop" size={28} color="#FFFFFF" />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("coach.session.start")}
              onPress={() => void handleStart()}
              style={({ pressed }) => [
                styles.startButton,
                { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              {isPreparing ? (
                <ActivityIndicator color={colors.accentInk} />
              ) : (
                <>
                  <Ionicons name="play" size={28} color={colors.accentInk} />
                  <AivoText style={[styles.startButtonText, { color: colors.accentInk }]}>
                    {t("mobile.coach.start")}
                  </AivoText>
                </>
              )}
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

/**
 * The copy of every warning of the camera.
 *
 * The domain owns the id of the warning and the app owns its words, so the
 * two languages stay in the dictionary of AIVO.
 */
const CAMERA_WARNING_KEYS: Record<CameraFacingWarningId, TranslationKey> = {
  cameraSideViewExpected: "mobile.coach.cameraSideViewExpected",
  cameraFrontViewExpected: "mobile.coach.cameraFrontViewExpected",
};

/**
 * The label of an exercise.
 *
 * The name of the exercise lives in the dictionary of AIVO, so the English
 * locale shows the same name as the picker does.
 */
function exerciseLabel(
  exerciseId: ExerciseId,
  t: (key: TranslationKey) => string,
): string {
  return t(`coach.exercise.${exerciseId}.name` as TranslationKey);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    paddingHorizontal: CoachSpacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: CoachSpacing.md,
  },
  headerText: {
    flex: 1,
    gap: CoachSpacing.xs,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: CoachSpacing.md,
  },
  exerciseName: {
    fontSize: 22,
    fontWeight: "700",
  },
  hint: {
    fontSize: 14,
  },
  disclosure: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.xs,
    marginTop: CoachSpacing.sm,
  },
  disclosureText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.xs,
    marginTop: CoachSpacing.sm,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  spacer: {
    flex: 1,
  },
  warning: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.sm,
    padding: CoachSpacing.md,
    borderRadius: CoachRadius.md,
    marginBottom: CoachSpacing.md,
  },
  warningText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 20,
  },
  countPanel: {
    alignItems: "center",
    paddingVertical: CoachSpacing.xl,
    borderRadius: CoachRadius.xl,
  },
  repCount: {
    fontSize: 88,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -3,
    fontVariant: ["tabular-nums"],
  },
  repLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 3,
    color: "rgba(255,255,255,0.72)",
  },
  controls: {
    alignItems: "center",
    paddingTop: CoachSpacing.xl,
  },
  startButton: {
    minHeight: 64,
    paddingHorizontal: CoachSpacing.xxl,
    borderRadius: CoachRadius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: CoachSpacing.sm,
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: "700",
  },
  stopButton: {
    width: 72,
    height: 72,
    borderRadius: CoachRadius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
