import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import { AivoBarChart } from "@/features/analysis/charts/aivo-bar-chart";
import { AivoLineChart } from "@/features/analysis/charts/aivo-line-chart";
import { MissionsWidget } from "@/features/missions/components/missions-widget";

import { DASHBOARD_PERIODS } from "../api";
import { useDashboard } from "../hooks/use-dashboard";
import {
  actionKey,
  actionReasonKey,
  actionValues,
  briefKey,
  briefValues,
  periodKey,
} from "../view-model";
import {
  MIN_TOUCH_TARGET,
  useDashboardColors,
} from "../theme";
import {
  DashboardRadius,
  DashboardSpacing,
} from "../scale";

/**
 * The dashboard screen.
 *
 * The screen is a report of what the data shows. Every number comes from the
 * server, and a metric that could not be calculated is shown as missing
 * instead of as a zero.
 */
export function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const styles = useStyles();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + DashboardSpacing.lg,
          paddingBottom: insets.bottom + DashboardSpacing.xxl,
        },
      ]}
      style={styles.screen}
    >
      <DashboardContent />
    </ScrollView>
  );
}

/**
 * The content of the dashboard.
 *
 * The content is separate from the scroll view, so a screen that already
 * scrolls does not nest a second scroll view inside the first one.
 */
export function DashboardContent() {
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = useDashboardColors();
  const styles = useStyles();
  const { dashboard, isLoading, hasError, period, setPeriod, reload } =
    useDashboard();

  if (isLoading && !dashboard) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator color={colors.accent} />
        <AivoText style={styles.mutedText}>{t("dashboard.loading")}</AivoText>
      </View>
    );
  }

  if (hasError && !dashboard) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <AivoText style={styles.title}>{t("dashboard.loadFailed")}</AivoText>
        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={styles.retryButton}
          testID="dashboard-retry"
        >
          <AivoText style={styles.retryButtonText}>{t("common.tryAgain")}</AivoText>
        </Pressable>
      </View>
    );
  }

  if (!dashboard) {
    return null;
  }

  const { today, goal, body, activity, workout, nutrition, brief, insights } =
    dashboard;

  return (
    <View style={styles.content}>
      <AivoText style={styles.eyebrow}>
        {t("mobile.dashboard.title").toUpperCase()}
      </AivoText>
      <AivoText style={styles.title}>{t("dashboard.title")}</AivoText>

      <View
        accessibilityLabel={t("dashboard.title")}
        accessibilityRole="tablist"
        style={styles.periodRow}
      >
        {DASHBOARD_PERIODS.map((candidate) => (
          <PeriodButton
            active={candidate === period}
            key={candidate}
            label={t(periodKey(candidate))}
            onPress={() => setPeriod(candidate)}
          />
        ))}
      </View>

      {hasError ? (
        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={styles.notice}
          testID="dashboard-error"
        >
          <AivoText style={styles.noticeText}>{t("dashboard.loadFailed")}</AivoText>
        </Pressable>
      ) : null}

      {/*
        The daily missions come first: the streak and the goal of the day are
        what the user opens the app for.
      */}
      <MissionsWidget />

      <Section title={t("dashboard.section.today")}>
        <View style={styles.metricGrid}>
          <Metric
            label={t("dashboard.card.activity")}
            value={
              today.activity.steps === null
                ? t("dashboard.missing")
                : `${today.activity.steps}`
            }
          />
          <Metric
            label={t("dashboard.card.calories")}
            value={
              today.calories.consumedCalories === null
                ? t("dashboard.missing")
                : `${Math.round(today.calories.consumedCalories)} kcal`
            }
          />
          <Metric
            label={t("dashboard.card.workout")}
            value={
              today.workout.minutes === null
                ? t("dashboard.missing")
                : `${Math.round(today.workout.minutes)} ${t("dashboard.card.minutes")}`
            }
          />
          <Metric
            label={t("dashboard.card.nutrition")}
            value={
              today.nutrition.progress === null
                ? t("dashboard.missing")
                : `${Math.round(today.nutrition.progress * 100)}%`
            }
          />
        </View>

        {today.activity.state !== "ready" ? (
          <AivoText style={styles.emptyText} testID="dashboard-steps-note">
            {today.activity.stepsTracked
              ? t("dashboard.steps.insufficient")
              : t("dashboard.steps.notTracked", {
                  goal: today.activity.stepGoal ?? "—",
                })}
          </AivoText>
        ) : null}
      </Section>

      <Section title={t("dashboard.score.title")}>
        <AivoText style={styles.scoreValue}>
          {dashboard.score.score === null
            ? t("dashboard.missing")
            : `${dashboard.score.score}`}
        </AivoText>
        <AivoText style={styles.metaText}>{t("dashboard.score.hint")}</AivoText>
      </Section>

      <Section title={t("dashboard.section.progress")}>
        <View style={styles.progressHeader}>
          <AivoText style={styles.progressLabel}>
            {t("dashboard.goal.progress")}
          </AivoText>
          <AivoText style={styles.progressValue}>
            {goal.progressPercent === null
              ? t("dashboard.missing")
              : `${Math.round(goal.progressPercent * 100)}%`}
          </AivoText>
        </View>

        <View
          accessibilityLabel={t("dashboard.goal.progress")}
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.round((goal.progressPercent ?? 0) * 100),
          }}
          style={styles.progressTrack}
          testID="dashboard-goal-progress"
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.brand,
                width: `${(goal.progressPercent ?? 0) * 100}%`,
              },
            ]}
          />
        </View>

        {body.series.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("dashboard.empty")}</AivoText>
        ) : (
          <AivoLineChart
            label={t("dashboard.body.title")}
            mode={mode}
            series={[body.series, body.movingAverageSeries]}
            target={goal.targetWeightKg}
          />
        )}
      </Section>

      <Section title={t("dashboard.section.activity")}>
        {activity.sessionsSeries.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("dashboard.empty")}</AivoText>
        ) : (
          <AivoBarChart
            label={t("dashboard.activity.title")}
            mode={mode}
            series={[activity.sessionsSeries]}
          />
        )}
      </Section>

      <Section title={t("dashboard.section.workout")}>
        <View style={styles.metricGrid}>
          <Metric
            label={t("dashboard.card.sessions")}
            value={`${workout.sessionsThisWeek}`}
          />
          <Metric
            label={t("dashboard.workout.minutesThisWeek")}
            value={`${Math.round(workout.minutesThisWeek)}`}
          />
          <Metric
            label={t("dashboard.workout.planned")}
            value={
              workout.plannedSessionsThisWeek === null
                ? t("dashboard.missing")
                : `${workout.plannedSessionsThisWeek}`
            }
          />
          <Metric
            label={t("dashboard.goal.progress")}
            value={
              workout.completionRate === null
                ? t("dashboard.missing")
                : `${Math.round(workout.completionRate * 100)}%`
            }
          />
        </View>

        {workout.frequencySeries.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("dashboard.empty")}</AivoText>
        ) : (
          <AivoBarChart
            label={t("dashboard.workout.title")}
            mode={mode}
            series={[workout.frequencySeries]}
          />
        )}
      </Section>

      <Section title={t("dashboard.section.nutrition")}>
        <View style={styles.metricGrid}>
          {nutrition.macros.map((macro) => (
            <Metric
              key={macro.id}
              label={t(
                macro.id === "protein"
                  ? "dashboard.card.protein"
                  : macro.id === "carbohydrates"
                    ? "dashboard.card.carbohydrates"
                    : "dashboard.card.fat",
              )}
              value={
                macro.consumed === null
                  ? t("dashboard.missing")
                  : `${Math.round(macro.consumed)} g`
              }
            />
          ))}
          <Metric
            label={t("dashboard.nutrition.adherence")}
            value={
              nutrition.calorieAdherence === null
                ? t("dashboard.missing")
                : `${Math.round(nutrition.calorieAdherence * 100)}%`
            }
          />
        </View>

        {nutrition.caloriesSeries.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("dashboard.empty")}</AivoText>
        ) : (
          <AivoLineChart
            label={t("dashboard.nutrition.title")}
            mode={mode}
            series={[nutrition.caloriesSeries]}
            target={nutrition.calorieTarget}
          />
        )}
      </Section>

      <Section title={t("dashboard.section.brief")}>
        {brief.map((item, index) => (
          <AivoText
            key={`${item.kind}-${index}`}
            style={styles.briefText}
            testID="dashboard-brief-item"
          >
            {t(briefKey(item.kind), briefValues(item.values))}
          </AivoText>
        ))}
      </Section>

      <Section title={t("dashboard.section.insights")}>
        {insights.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("dashboard.insights.empty")}</AivoText>
        ) : (
          insights.map((insight) => (
            <View key={insight.id} style={styles.insight} testID="dashboard-insight">
              <AivoText style={styles.insightTitle}>{insight.title}</AivoText>
              <AivoText style={styles.insightMessage}>{insight.message}</AivoText>
            </View>
          ))
        )}
      </Section>

      <Section title={t("dashboard.section.recommendations")}>
        {dashboard.recommendations.map((action) => (
          <View
            key={action.id}
            style={styles.recommendation}
            testID="dashboard-recommendation"
          >
            <AivoText style={styles.recommendationTitle}>
              {t(actionKey(action.kind), actionValues(action.values))}
            </AivoText>
            <AivoText style={styles.recommendationReason}>
              {t(actionReasonKey(action.kind), actionValues(action.values))}
            </AivoText>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(routeOf(action.route) as never)}
              style={styles.recommendationButton}
              testID={`dashboard-recommendation-${action.id}`}
            >
              <AivoText style={styles.recommendationButtonText}>
                {t("dashboard.action.open")}
              </AivoText>
            </Pressable>
          </View>
        ))}
      </Section>
    </View>
  );
}

/**
 * The path of a feature of the app.
 */
function routeOf(route: "coach" | "nutrition" | "analysis"): string {
  switch (route) {
    case "coach":
      return "/coach";
    case "nutrition":
      return "/plan/nutrition";
    default:
      return "/progress";
  }
}

/**
 * One section of the dashboard.
 */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();

  return (
    <View style={styles.section}>
      <AivoText style={styles.sectionTitle}>{title}</AivoText>
      {children}
    </View>
  );
}

/**
 * One metric of the dashboard.
 */
function Metric({ label, value }: { label: string; value: string }) {
  const styles = useStyles();

  return (
    <View style={styles.metric}>
      <AivoText style={styles.metricLabel}>{label}</AivoText>
      <AivoText style={styles.metricValue}>{value}</AivoText>
    </View>
  );
}

/**
 * One button of the period selector.
 */
function PeriodButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.periodButton, active && styles.periodButtonActive]}
      testID={`dashboard-period-${label}`}
    >
      <AivoText style={[styles.periodButtonText, active && styles.periodButtonTextActive]}>
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The styles of the dashboard screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useDashboardColors();

  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          backgroundColor: colors.canvas,
        },
        centered: {
          alignItems: "center",
          justifyContent: "center",
          gap: DashboardSpacing.md,
          paddingHorizontal: DashboardSpacing.xl,
        },
        content: {
          paddingHorizontal: DashboardSpacing.lg,
          gap: DashboardSpacing.lg,
        },
        eyebrow: {
          color: colors.muted,
          fontSize: 12,
          fontWeight: "700",
          letterSpacing: 1.6,
        },
        title: {
          color: colors.ink,
          fontSize: 30,
          fontWeight: "800",
          letterSpacing: -0.6,
        },
        mutedText: {
          color: colors.muted,
          fontSize: 14,
        },
        periodRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: DashboardSpacing.sm,
        },
        periodButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: DashboardSpacing.lg,
          borderRadius: DashboardRadius.pill,
          backgroundColor: colors.mist,
        },
        periodButtonActive: {
          backgroundColor: colors.brandSurface,
        },
        periodButtonText: {
          color: colors.muted,
          fontSize: 13,
          fontWeight: "700",
        },
        periodButtonTextActive: {
          color: colors.onBrand,
        },
        notice: {
          backgroundColor: colors.mist,
          borderRadius: DashboardRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          padding: DashboardSpacing.md,
        },
        noticeText: {
          color: colors.muted,
          fontSize: 14,
        },
        retryButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: DashboardSpacing.xl,
          borderRadius: DashboardRadius.pill,
          backgroundColor: colors.accent,
        },
        retryButtonText: {
          color: colors.accentInk,
          fontSize: 15,
          fontWeight: "700",
        },
        section: {
          backgroundColor: colors.surface,
          borderRadius: DashboardRadius.xl,
          borderWidth: 1,
          borderColor: colors.line,
          padding: DashboardSpacing.lg,
          gap: DashboardSpacing.md,
        },
        sectionTitle: {
          color: colors.brand,
          fontSize: 12,
          fontWeight: "700",
          letterSpacing: 1.2,
          opacity: 0.8,
        },
        metricGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: DashboardSpacing.sm,
        },
        metric: {
          flexGrow: 1,
          flexBasis: "45%",
          backgroundColor: colors.mist,
          borderRadius: DashboardRadius.lg,
          paddingHorizontal: DashboardSpacing.md,
          paddingVertical: DashboardSpacing.sm,
        },
        metricLabel: {
          color: colors.muted,
          fontSize: 11,
        },
        metricValue: {
          color: colors.ink,
          fontSize: 18,
          fontWeight: "700",
          marginTop: 2,
        },
        scoreValue: {
          color: colors.ink,
          fontSize: 48,
          fontWeight: "800",
          letterSpacing: -1.6,
        },
        emptyText: {
          color: colors.muted,
          fontSize: 15,
          lineHeight: 22,
        },
        metaText: {
          color: colors.muted,
          fontSize: 13,
        },
        progressHeader: {
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: DashboardSpacing.md,
        },
        progressLabel: {
          color: colors.ink,
          fontSize: 15,
          fontWeight: "600",
        },
        progressValue: {
          color: colors.ink,
          fontSize: 18,
          fontWeight: "700",
        },
        progressTrack: {
          height: 10,
          borderRadius: DashboardRadius.pill,
          backgroundColor: colors.mist,
          overflow: "hidden",
        },
        progressFill: {
          height: "100%",
          borderRadius: DashboardRadius.pill,
        },
        briefText: {
          color: colors.ink,
          fontSize: 15,
          lineHeight: 23,
        },
        insight: {
          backgroundColor: colors.mist,
          borderRadius: DashboardRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          padding: DashboardSpacing.md,
          gap: 4,
        },
        insightTitle: {
          color: colors.ink,
          fontSize: 15,
          fontWeight: "600",
        },
        insightMessage: {
          color: colors.muted,
          fontSize: 13,
          lineHeight: 19,
        },
        recommendation: {
          backgroundColor: colors.mist,
          borderRadius: DashboardRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          padding: DashboardSpacing.md,
          gap: 6,
        },
        recommendationTitle: {
          color: colors.ink,
          fontSize: 15,
          fontWeight: "700",
        },
        recommendationReason: {
          color: colors.muted,
          fontSize: 13,
          lineHeight: 19,
        },
        recommendationButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignSelf: "flex-start",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: DashboardSpacing.xl,
          borderRadius: DashboardRadius.pill,
          backgroundColor: colors.brandSurface,
        },
        recommendationButtonText: {
          color: colors.onBrand,
          fontSize: 14,
          fontWeight: "700",
        },
      }),
    [colors],
  );
}
