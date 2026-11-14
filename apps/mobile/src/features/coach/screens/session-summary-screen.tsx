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

import { useAuth } from "@/features/auth/hooks/use-auth";
import { getBodyState, getRecommendations } from "../api";
import { CoachRadius, CoachSpacing, useCoachColors } from "../theme";

/**
 * The screen that follows a session.
 *
 * The screen shows what the coach understood: the state of the body and the
 * next recommendation. The numbers come from the server, so the summary is
 * the same on every device.
 */
export function SessionSummaryScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getToken } = useAuth();

  const [message, setMessage] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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

        <Text style={[styles.title, { color: colors.ink }]}>Hoàn thành rồi!</Text>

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

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Về trang huấn luyện viên"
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
            Về trang huấn luyện viên
          </Text>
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