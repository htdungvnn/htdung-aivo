import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useLocale } from "@/features/settings/locale-provider";
import { getBodyState, getRecommendations } from "../api";
import { createRecordingFileSystem } from "../tracking/recording-file-system";
import { takeRecordedVideo } from "../tracking/recorded-video";
import { CoachRadius, CoachSpacing, useCoachColors } from "../theme";

/**
 * The screen that follows a session.
 *
 * The screen shows what the coach understood: the state of the body and the
 * next recommendation. The numbers come from the server, so the summary is
 * the same on every device.
 *
 * When the user recorded the session, the video is here too. It stays on the
 * device and the user can delete it with one tap.
 */
export function SessionSummaryScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getToken } = useAuth();
  const { t } = useLocale();

  const [message, setMessage] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // The video of the session is read once: a second visit to the summary does
  // not show a video of a session that is over.
  const [videoUri, setVideoUri] = useState<string | null>(() =>
    takeRecordedVideo()?.uri ?? null,
  );

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);

      return;
    }

    try {
      const [state, list] = await Promise.all([
        getBodyState(token),
        getRecommendations(token),
      ]);

      setMessage(
        state.bodyState?.message ??
          "Buổi tập đã được ghi nhận. Trạng thái của bạn đang được cập nhật.",
      );
      setRecommendation(list.recommendations[0]?.reason ?? null);
    } catch {
      setMessage(
        "Buổi tập đã được ghi nhận trên thiết bị. Phần tóm tắt sẽ có khi bạn có mạng.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load]);

  const handleDeleteVideo = useCallback(() => {
    if (!videoUri) {
      return;
    }

    createRecordingFileSystem().remove(videoUri);
    setVideoUri(null);
  }, [videoUri]);

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: "Tổng kết", headerShown: false }} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + CoachSpacing.xxl },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.lime }]}>
          <Ionicons name="checkmark" size={40} color={colors.limeInk} />
        </View>

        <Text style={[styles.title, { color: colors.ink }]}>
          {t("mobile.coach.summaryTitle")}
        </Text>

        {isLoading ? (
          <ActivityIndicator color={colors.lime} />
        ) : (
          <>
            {message ? (
              <Text style={[styles.message, { color: colors.muted }]}>
                {message}
              </Text>
            ) : null}

            {recommendation ? (
              <View
                style={[
                  styles.recommendation,
                  { backgroundColor: colors.surface, borderColor: colors.line },
                ]}
              >
                <Ionicons name="sparkles" size={20} color={colors.forest} />
                <Text style={[styles.recommendationText, { color: colors.ink }]}>
                  {recommendation}
                </Text>
              </View>
            ) : null}
          </>
        )}

        {videoUri ? (
          <RecordedVideoPanel uri={videoUri} onDelete={handleDeleteVideo} />
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("mobile.coach.backToCoach")}
          onPress={() => router.replace("/coach")}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.forest,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.surface }]}>
            {t("mobile.coach.backToCoach")}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/**
 * The panel that shows the video of the session.
 *
 * The video never leaves the device: the panel is the only place where it
 * can be played, and the delete button removes the file for good.
 */
function RecordedVideoPanel({
  uri,
  onDelete,
}: {
  uri: string;
  onDelete: () => void;
}) {
  const colors = useCoachColors();
  const { t } = useLocale();

  const player = useVideoPlayer(uri, (videoPlayer) => {
    videoPlayer.loop = false;
  });

  return (
    <View style={[styles.videoPanel, { borderColor: colors.line }]}>
      <VideoView
        player={player}
        style={styles.video}
        nativeControls
        contentFit="contain"
        allowsPictureInPicture
      />

      <View style={styles.videoFooter}>
        <View style={styles.videoNote}>
          <Ionicons name="lock-closed" size={14} color={colors.muted} />
          <Text style={[styles.videoNoteText, { color: colors.muted }]}>
            {t("mobile.coach.recordingReady")}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("mobile.coach.deleteRecording")}
          onPress={onDelete}
          style={({ pressed }) => [
            styles.deleteButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="trash-outline" size={16} color={colors.danger} />
          <Text style={[styles.deleteText, { color: colors.danger }]}>
            {t("mobile.coach.deleteRecording")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: CoachSpacing.xl,
    gap: CoachSpacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: CoachRadius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  recommendation: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: CoachSpacing.md,
    padding: CoachSpacing.lg,
    borderRadius: CoachRadius.md,
    borderWidth: 1,
    width: "100%",
  },
  recommendationText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  videoPanel: {
    width: "100%",
    borderRadius: CoachRadius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  video: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000000",
  },
  videoFooter: {
    padding: CoachSpacing.md,
    gap: CoachSpacing.md,
  },
  videoNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.sm,
  },
  videoNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.sm,
    alignSelf: "flex-start",
    minHeight: 44,
  },
  deleteText: {
    fontSize: 14,
    fontWeight: "600",
  },
  button: {
    minHeight: 56,
    borderRadius: CoachRadius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: CoachSpacing.xl,
    width: "100%",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "700",
  },
});
