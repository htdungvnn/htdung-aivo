import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ExerciseId } from "@aivo/types";
import { EXERCISE_PROFILES } from "@aivo/coach-content";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useLocale } from "@/features/settings/locale-provider";
import { uploadWorkoutSession } from "../api";
import { useWorkout } from "../hooks/use-workout";
import { createSessionStore } from "../storage/session-store";
import type { DetectorResult, PoseTrackingEngine } from "../tracking/engine";
import { PoseCamera } from "../tracking/pose-camera";
import { createPoseEngine } from "../tracking/pose.engine";
import { createFeedbackSpeaker } from "../tracking/feedback-speaker";
import { useVoicePreferences } from "../voice-provider";
import { CoachRadius, CoachSpacing, useCoachColors } from "../theme";

/**
 * The screen of a live session.
 *
 * The screen is read at a glance: the number of repetitions is the biggest
 * thing on it, and the correction of the coach appears where the user is
 * looking.
 */
export function WorkoutSessionScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getToken } = useAuth();
  const { locale } = useLocale();
  const { preferences } = useVoicePreferences();

  const params = useLocalSearchParams<{ exercise?: string }>();
  const exerciseId = (params.exercise ?? "SQUAT") as ExerciseId;
  const profile = EXERCISE_PROFILES[exerciseId];

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreparing, setIsPreparing] = useState(true);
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

  const store = useMemo(() => createSessionStore(), []);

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

      setError("Không thể mở camera. Bạn có thể vẫn tập và ghi nhận thủ công.");
    }
  }, [start]);

  const handleStop = useCallback(async () => {
    isTrackingRef.current = false;

    await stop();
    router.replace("/coach/summary");
  }, [router, stop]);

  const isLowConfidence = state.quality === "LOW_CONFIDENCE";

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: profile.exerciseId, headerShown: false }} />

      <PoseCamera
        onDetection={handleDetection}
        onReady={() => {
          setIsPreparing(false);
        }}
        onPermissionDenied={() => {
          setIsPreparing(false);
          setError(
            "AIVO cần quyền camera để theo dõi chuyển động của bạn. Bạn có thể vẫn tập và ghi nhận thủ công.",
          );
        }}
        onError={() => {
          setIsPreparing(false);
          setError(
            "Không thể chạy mô hình theo dõi chuyển động. Bạn có thể vẫn tập và ghi nhận thủ công.",
          );
        }}
      />

      <View style={[styles.overlay, { paddingTop: insets.top + CoachSpacing.lg }]}>
        <View style={styles.header}>
          <Text style={[styles.exerciseName, { color: "#FFFFFF" }]}>
            {exerciseLabel(exerciseId)}
          </Text>
          <Text style={[styles.hint, { color: "rgba(255,255,255,0.72)" }]}>
            {profile.preferredCameraView === "FRONT"
              ? "Đặt camera chính diện"
              : "Đặt camera sang bên hông"}
          </Text>
        </View>

        <View style={styles.spacer} />

        {isLowConfidence ? (
          <View style={[styles.warning, { backgroundColor: colors.danger }]}>
            <Ionicons name="alert-circle" size={20} color="#FFFFFF" />
            <Text style={styles.warningText}>
              Hãy đưa toàn bộ cơ thể vào khung hình
            </Text>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.warning, { backgroundColor: colors.danger }]}>
            <Ionicons name="alert-circle" size={20} color="#FFFFFF" />
            <Text style={styles.warningText}>{error}</Text>
          </View>
        ) : null}

        <View style={[styles.countPanel, { backgroundColor: "rgba(0,0,0,0.42)" }]}>
          <Text style={styles.repCount}>{state.reps}</Text>
          <Text style={styles.repLabel}>REPS</Text>
        </View>

        <View style={styles.spacer} />

        <View style={styles.controls}>
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : state.isTracking ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kết thúc buổi tập"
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
              accessibilityLabel="Bắt đầu buổi tập"
              onPress={() => void handleStart()}
              style={({ pressed }) => [
                styles.startButton,
                { backgroundColor: colors.lime, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              {isPreparing ? (
                <ActivityIndicator color={colors.limeInk} />
              ) : (
                <>
                  <Ionicons name="play" size={28} color={colors.limeInk} />
                  <Text style={[styles.startButtonText, { color: colors.limeInk }]}>
                    Bắt đầu
                  </Text>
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
 * The label of an exercise.
 */
function exerciseLabel(exerciseId: ExerciseId): string {
  switch (exerciseId) {
    case "SQUAT":
      return "Squat";
    case "LUNGE":
      return "Lunge";
    case "PUSH_UP":
      return "Push-up";
    case "BICEP_CURL":
      return "Curl tay";
    case "SHOULDER_PRESS":
      return "Nút cỏ vai";
    case "PLANK":
      return "Plank";
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    paddingHorizontal: CoachSpacing.xl,
    paddingBottom: CoachSpacing.xxl,
  },
  header: {
    gap: CoachSpacing.xs,
  },
  exerciseName: {
    fontSize: 22,
    fontWeight: "700",
  },
  hint: {
    fontSize: 13,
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
