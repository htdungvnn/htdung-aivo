import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatDate, type TranslationKey } from "@aivo/i18n";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useWorkoutSession } from "../hooks/use-workout-sessions";

/**
 * The detail of one workout session.
 *
 * The screen shows what the device measured and what the server derived from
 * it. Every number comes from the server: the client never recomputes a
 * repetition, a rate or a load.
 *
 * The form issues are named by the dictionary of AIVO, so the same rule reads
 * the same way in both languages and on both platforms.
 */
export function SessionDetailScreen({ sessionId }: { sessionId: string }) {
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const { loadState, session, errorMessage, refresh } =
    useWorkoutSession(sessionId);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          backgroundColor: colors.canvas,
          paddingTop: insets.top + FeatureSpacing.lg,
          paddingBottom: insets.bottom + FeatureSpacing.xxl,
        },
      ]}
    >
      <ScreenHeader
        description={
          session ? formatDate(locale, session.completedAt) : undefined
        }
        eyebrow={t("navigation.coach")}
        title={t("coach.session.detailTitle")}
      />

      {loadState === "loading" ? (
        <AivoText style={{ color: colors.muted }}>{t("common.loading")}</AivoText>
      ) : null}

      {loadState === "error" ? (
        <ErrorState
          description={errorMessage ?? undefined}
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          testID="coach-session-detail-error"
          title={t("coach.session.detailFailed")}
        />
      ) : null}

      {loadState === "ready" && session ? (
        <>
          <View style={styles.metrics} testID="coach-session-metrics">
            <Metric
              label={t("coach.session.duration")}
              value={t("coach.session.minutes", {
                minutes: session.durationMinutes,
              })}
            />
            <Metric
              label={t("coach.session.reps")}
              value={String(session.totalReps)}
            />
            <Metric
              label={t("coach.session.validReps")}
              value={String(session.validReps)}
            />
            <Metric
              label={t("coach.session.exertion")}
              value={
                session.perceivedExertion === null
                  ? t("coach.session.exertionUnknown")
                  : String(session.perceivedExertion)
              }
            />
          </View>

          <Panel title={t("coach.session.exercises")}>
            {session.exercises.length === 0 ? (
              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {t("coach.session.noFormIssues")}
              </AivoText>
            ) : (
              session.exercises.map((exercise) => (
                <View
                  key={exercise.exerciseId}
                  style={[styles.exercise, { borderColor: colors.line }]}
                  testID={`coach-session-exercise-${exercise.exerciseId}`}
                >
                  <AivoText style={[styles.exerciseTitle, { color: colors.ink }]}>
                    {t(
                      `coach.exercise.${exercise.exerciseId}.name` as TranslationKey,
                    )}
                  </AivoText>

                  <AivoText style={[styles.muted, { color: colors.muted }]}>
                    {t("coach.sessionSummary", {
                      reps: exercise.detectedReps,
                      valid: exercise.validReps,
                    })}
                  </AivoText>

                  {exercise.formIssues.length === 0 ? (
                    <AivoText style={[styles.muted, { color: colors.muted }]}>
                      {t("coach.session.noFormIssues")}
                    </AivoText>
                  ) : (
                    exercise.formIssues.map((issue) => (
                      <AivoText
                        key={issue.ruleId}
                        style={[styles.muted, { color: colors.muted }]}
                        testID={`coach-session-issue-${issue.ruleId}`}
                      >
                        {t(`coach.guide.${issue.ruleId}` as TranslationKey)} ·{" "}
                        {t("coach.session.issueCount", { count: issue.count })}
                      </AivoText>
                    ))
                  )}
                </View>
              ))
            )}
          </Panel>
        </>
      ) : null}
    </ScrollView>
  );
}

/**
 * One metric of the session.
 */
function Metric({ label, value }: { label: string; value: string }) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={[styles.metric, { backgroundColor: colors.mist }]}>
      <AivoText style={[styles.metricLabel, { color: colors.muted }]}>
        {label}
      </AivoText>
      <AivoText style={[styles.metricValue, { color: colors.ink }]}>
        {value}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: FeatureSpacing.md,
    paddingHorizontal: FeatureSpacing.lg,
  },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FeatureSpacing.sm,
  },
  metric: {
    flexGrow: 1,
    flexBasis: "45%",
    padding: FeatureSpacing.md,
    borderRadius: FeatureRadius.md,
    gap: 2,
  },
  metricLabel: {
    ...Typography.caption,
  },
  metricValue: {
    ...Typography.subheading,
    fontWeight: "700",
  },
  exercise: {
    gap: 2,
    paddingVertical: FeatureSpacing.sm,
    borderTopWidth: 1,
  },
  exerciseTitle: {
    ...Typography.body,
    fontWeight: "600",
  },
  muted: {
    ...Typography.small,
  },
});
