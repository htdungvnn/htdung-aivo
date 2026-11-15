import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { ANALYSIS_PERIODS } from "../api";
import { AivoBarChart } from "../charts/aivo-bar-chart";
import { AivoLineChart } from "../charts/aivo-line-chart";
import { useAnalysis } from "../hooks/use-analysis";
import {
  confidenceKey,
  goalKey,
  insightTypeKey,
  periodKey,
  trendKey,
} from "../keys";
import {
  MIN_TOUCH_TARGET,
  useAnalysisColors,
} from "../theme";
import {
  AnalysisRadius,
  AnalysisSpacing,
} from "../scale";
import {
  bodyMetrics,
  movementMetrics,
  nutritionMetrics,
  recoveryMetrics,
  workoutMetrics,
  type DisplayMetric,
} from "../view-model";

/**
 * The analysis screen.
 *
 * The screen is a report of what the data shows. Every number comes from the
 * server, and a metric that could not be calculated is shown as missing
 * instead of as a zero.
 */
export function AnalysisScreen() {
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = useAnalysisColors();
  const styles = useStyles();
  const { overview, isLoading, hasError, period, setPeriod, reload } =
    useAnalysis();

  if (isLoading && !overview) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator color={colors.accent} />
        <AivoText style={styles.mutedText}>{t("analysis.loading")}</AivoText>
      </View>
    );
  }

  if (hasError && !overview) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <AivoText style={styles.title}>{t("analysis.loadFailed")}</AivoText>
        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={styles.retryButton}
          testID="analysis-retry"
        >
          <AivoText style={styles.retryButtonText}>{t("common.tryAgain")}</AivoText>
        </Pressable>
      </View>
    );
  }

  if (!overview) {
    return null;
  }

  const { body, goal, nutrition, workout, insights } = overview;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + AnalysisSpacing.lg,
          paddingBottom: insets.bottom + AnalysisSpacing.xxl,
        },
      ]}
      style={styles.screen}
    >
      <AivoText style={styles.eyebrow}>{t("mobile.analysis.open").toUpperCase()}</AivoText>
      <AivoText style={styles.title}>{t("analysis.title")}</AivoText>

      <View
        accessibilityLabel={t("analysis.title")}
        accessibilityRole="tablist"
        style={styles.periodRow}
      >
        {ANALYSIS_PERIODS.map((candidate) => (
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
          testID="analysis-error"
        >
          <AivoText style={styles.noticeText}>{t("analysis.loadFailed")}</AivoText>
        </Pressable>
      ) : null}

      <Section title={t("analysis.section.body")}>
        <MetricGrid metrics={bodyMetrics(locale, overview)} />

        {body.weightSeries.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("analysis.chart.empty")}</AivoText>
        ) : (
          <AivoLineChart
            label={t("analysis.chart.summary", {
              label: t("analysis.chart.weightTitle"),
              from: overview.from,
              to: overview.to,
            })}
            mode={mode}
            series={[body.weightSeries, body.weightMovingAverageSeries]}
            target={body.targetWeightKg}
          />
        )}

        <AivoText style={styles.metaText}>
          {t(trendKey(body.weightTrend.direction))} ·{" "}
          {t("analysis.metric.confidence")}: {t(confidenceKey(body.confidence))}
        </AivoText>
      </Section>

      <Section title={t("analysis.section.goal")}>
        <View style={styles.progressHeader}>
          <AivoText style={styles.progressLabel}>{t(goalKey(goal.type))}</AivoText>
          <AivoText style={styles.progressValue}>
            {goal.progressPercent === null
              ? t("analysis.missing")
              : `${Math.round(goal.progressPercent * 100)}%`}
          </AivoText>
        </View>

        <View
          accessibilityLabel={t(goalKey(goal.type))}
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.round((goal.progressPercent ?? 0) * 100),
          }}
          style={styles.progressTrack}
          testID="analysis-goal-progress"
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
      </Section>

      <Section title={t("analysis.section.nutrition")}>
        <MetricGrid metrics={nutritionMetrics(locale, overview)} />

        {nutrition.caloriesSeries.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("analysis.chart.empty")}</AivoText>
        ) : (
          <AivoLineChart
            label={t("analysis.chart.summary", {
              label: t("analysis.chart.caloriesTitle"),
              from: overview.from,
              to: overview.to,
            })}
            mode={mode}
            series={[nutrition.caloriesSeries]}
            target={nutrition.targetCalories}
          />
        )}
      </Section>

      <Section title={t("analysis.section.workout")}>
        <MetricGrid metrics={workoutMetrics(locale, overview)} />

        {workout.weeklyFrequencySeries.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("analysis.chart.empty")}</AivoText>
        ) : (
          <AivoBarChart
            label={t("analysis.chart.summary", {
              label: t("analysis.chart.sessionsTitle"),
              from: overview.from,
              to: overview.to,
            })}
            mode={mode}
            series={[workout.weeklyFrequencySeries]}
          />
        )}
      </Section>

      <Section title={t("analysis.section.movement")}>
        <MetricGrid metrics={movementMetrics(locale, overview)} />
      </Section>

      <Section title={t("analysis.section.recovery")}>
        <MetricGrid metrics={recoveryMetrics(locale, overview)} />
      </Section>

      <Section title={t("analysis.section.insights")}>
        {insights.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("analysis.insights.empty")}</AivoText>
        ) : (
          insights.map((insight) => (
            <View
              key={insight.id}
              style={styles.insight}
              testID="analysis-insight"
            >
              <AivoText style={styles.insightKind}>
                {t(insightTypeKey(insight.type))}
              </AivoText>
              <AivoText style={styles.insightTitle}>{insight.title}</AivoText>
              <AivoText style={styles.insightMessage}>{insight.message}</AivoText>
            </View>
          ))
        )}
      </Section>
    </ScrollView>
  );
}

/**
 * One section of the analysis.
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
 * One metric of the analysis.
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
 * The grid of the metrics of a section.
 *
 * A metric that could not be calculated is shown as missing instead of as a
 * zero, so the visitor never reads a value the data does not support.
 */
function MetricGrid({ metrics }: { metrics: DisplayMetric[] }) {
  const styles = useStyles();
  const { t } = useLocale();

  return (
    <View style={styles.metricGrid}>
      {metrics.map((metric) => (
        <Metric
          key={metric.label}
          label={t(metric.label as TranslationKey)}
          value={
            metric.value === null
              ? t("analysis.missing")
              : metric.isTranslationKey
                ? t(metric.value as TranslationKey)
                : metric.value
          }
        />
      ))}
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
      testID={`analysis-period-${label}`}
    >
      <AivoText style={[styles.periodButtonText, active && styles.periodButtonTextActive]}>
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The styles of the analysis screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useAnalysisColors();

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
          gap: AnalysisSpacing.md,
          paddingHorizontal: AnalysisSpacing.xl,
        },
        content: {
          paddingHorizontal: AnalysisSpacing.lg,
          gap: AnalysisSpacing.lg,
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
          gap: AnalysisSpacing.sm,
        },
        periodButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: AnalysisSpacing.lg,
          borderRadius: AnalysisRadius.pill,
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
          borderRadius: AnalysisRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          padding: AnalysisSpacing.md,
        },
        noticeText: {
          color: colors.muted,
          fontSize: 14,
        },
        retryButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: AnalysisSpacing.xl,
          borderRadius: AnalysisRadius.pill,
          backgroundColor: colors.accent,
        },
        retryButtonText: {
          color: colors.accentInk,
          fontSize: 15,
          fontWeight: "700",
        },
        section: {
          backgroundColor: colors.surface,
          borderRadius: AnalysisRadius.xl,
          borderWidth: 1,
          borderColor: colors.line,
          padding: AnalysisSpacing.lg,
          gap: AnalysisSpacing.md,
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
          gap: AnalysisSpacing.sm,
        },
        metric: {
          flexGrow: 1,
          flexBasis: "45%",
          backgroundColor: colors.mist,
          borderRadius: AnalysisRadius.lg,
          paddingHorizontal: AnalysisSpacing.md,
          paddingVertical: AnalysisSpacing.sm,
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
          gap: AnalysisSpacing.md,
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
          borderRadius: AnalysisRadius.pill,
          backgroundColor: colors.mist,
          overflow: "hidden",
        },
        progressFill: {
          height: "100%",
          borderRadius: AnalysisRadius.pill,
        },
        insight: {
          backgroundColor: colors.mist,
          borderRadius: AnalysisRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          padding: AnalysisSpacing.md,
          gap: 4,
        },
        insightKind: {
          color: colors.brand,
          fontSize: 11,
          fontWeight: "700",
          letterSpacing: 0.8,
          opacity: 0.8,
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
      }),
    [colors],
  );
}
