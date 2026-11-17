import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { formatDate } from "@aivo/i18n";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useWorkoutSessions } from "../hooks/use-workout-sessions";

/**
 * The history of the workout sessions.
 *
 * The screen answers the question "what did I train, and how did it go?".
 * Every number comes from the summary the server derived: the client never
 * recomputes a repetition or a rate.
 *
 * The detail of a session lives on its own screen, so a session can be
 * opened from a deep link and from the list.
 */
export function SessionHistoryScreen({
  eyebrowKey = "navigation.plan",
}: {
  /** The destination the history is opened from. */
  eyebrowKey?: "navigation.plan" | "navigation.coach";
} = {}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const { loadState, sessions, errorMessage, refresh } = useWorkoutSessions();

  return (
    <ScrollView
      // The canvas is painted on the scroll view, not on its content, so a
      // short list never leaves the lower half of the screen black.
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + FeatureSpacing.lg,
          paddingBottom: insets.bottom + FeatureSpacing.xxl,
        },
      ]}
    >
      <ScreenHeader
        description={t("coach.session.historyDescription")}
        eyebrow={t(eyebrowKey)}
        title={t("coach.session.historyTitle")}
      />

      {loadState === "loading" ? (
        <AivoText style={{ color: colors.muted }}>{t("common.loading")}</AivoText>
      ) : null}

      {loadState === "error" ? (
        <ErrorState
          description={errorMessage ?? undefined}
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          testID="coach-session-history-error"
          title={t("coach.session.detailFailed")}
        />
      ) : null}

      {loadState === "ready" && sessions.length === 0 ? (
        <EmptyState
          description={t("coach.session.historyDescription")}
          testID="coach-session-history-empty"
          title={t("coach.session.historyEmpty")}
        />
      ) : null}

      {loadState === "ready" && sessions.length > 0 ? (
        <View style={styles.list} testID="coach-session-list">
          {sessions.map((session) => (
            <Pressable
              accessibilityLabel={t("coach.session.a11y.openDetail")}
              accessibilityRole="button"
              key={session.id}
              onPress={() =>
                router.push({
                  pathname: "/plan/workout/session/[sessionId]",
                  params: { sessionId: session.sessionId },
                })
              }
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: colors.surface, borderColor: colors.line },
                pressed ? styles.pressed : null,
              ]}
              testID={`coach-session-row-${session.id}`}
            >
              <View style={styles.rowBody}>
                <AivoText style={[styles.rowTitle, { color: colors.ink }]}>
                  {t("coach.sessionSummary", {
                    reps: session.totalReps,
                    valid: session.validReps,
                  })}
                </AivoText>

                <AivoText style={[styles.rowMeta, { color: colors.muted }]}>
                  {formatDate(locale, session.completedAt)}
                </AivoText>
              </View>

              <AivoText style={[styles.rowMeta, { color: colors.muted }]}>
                {t("coach.session.minutes", {
                  minutes: session.durationMinutes,
                })}
              </AivoText>

              <Ionicons color={colors.muted} name="chevron-forward" size={18} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: FeatureSpacing.md,
    paddingHorizontal: FeatureSpacing.lg,
  },
  list: {
    gap: FeatureSpacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.sm,
    minHeight: 56,
    padding: FeatureSpacing.md,
    borderRadius: FeatureRadius.lg,
    borderWidth: 1,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...Typography.body,
    fontWeight: "600",
  },
  rowMeta: {
    ...Typography.caption,
  },
  pressed: {
    opacity: 0.6,
  },
});
