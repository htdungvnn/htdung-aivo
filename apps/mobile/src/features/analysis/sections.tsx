import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import type { ReactNode } from "react";

import { copyText, type TranslationKey } from "@aivo/i18n";
import type {
  AnalysisInsight,
  BodyAnalysis,
  MovementAnalysis,
  NutritionAnalysis,
  RecoveryAnalysis,
  WorkoutAnalysis,
} from "@aivo/types";
import {
  bodyMetrics,
  confidenceKey,
  dimensionMetrics,
  goalKey,
  insightTypeKey,
  movementMetrics,
  nutritionMetrics,
  recoveryMetrics,
  recoveryKey,
  trendKey,
  workoutMetrics,
  type AnalysisDimension,
  type DimensionDomain,
  type DisplayMetric,
} from "@aivo/analysis-content";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { AivoBarChart } from "./charts/aivo-bar-chart";
import { AivoLineChart } from "./charts/aivo-line-chart";
import { MIN_TOUCH_TARGET, useAnalysisColors } from "./theme";
import { AnalysisRadius, AnalysisSpacing } from "./scale";

/**
 * The sections of the analysis.
 *
 * The overview shows every section, and the screen of a single dimension
 * shows one of them. Both screens read the same components, so a section
 * never says one thing on the overview and another thing on its own screen.
 *
 * Every section takes the domain of the server, so the overview and the
 * dimension endpoint feed the very same markup.
 */

/**
 * One section of the analysis.
 */
export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const styles = useStyles();

  return (
    <View style={styles.section}>
      <AivoText style={styles.sectionTitle}>{title}</AivoText>
      {children}
    </View>
  );
}

/**
 * The grid of the metrics of a section.
 *
 * A metric that could not be calculated is shown as missing instead of as a
 * zero, so the visitor never reads a value the data does not support.
 */
export function MetricGrid({ metrics }: { metrics: DisplayMetric[] }) {
  const styles = useStyles();
  const { t } = useLocale();

  return (
    <View style={styles.metricGrid}>
      {metrics.map((metric) => (
        <View key={metric.label} style={styles.metric}>
          <AivoText style={styles.metricLabel}>
            {t(metric.label as TranslationKey)}
          </AivoText>
          <AivoText style={styles.metricValue}>
            {metric.value === null
              ? t("analysis.missing")
              : metric.isTranslationKey
                ? t(metric.value as TranslationKey)
                : metric.value}
          </AivoText>
        </View>
      ))}
    </View>
  );
}

/**
 * The section of the body.
 */
export function BodySection({
  body,
  from,
  to,
}: {
  body: BodyAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const styles = useStyles();

  return (
    <Section title={t("analysis.section.body")}>
      <MetricGrid metrics={bodyMetrics(locale, body)} />

      {body.weightSeries.points.length === 0 ? (
        <AivoText style={styles.emptyText}>{t("analysis.chart.empty")}</AivoText>
      ) : (
        <AivoLineChart
          label={t("analysis.chart.summary", {
            label: t("analysis.chart.weightTitle"),
            from,
            to,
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
  );
}

/**
 * The section of the goal.
 */
export function GoalSection({
  goal,
}: {
  goal: {
    type: "weight_loss" | "weight_gain" | "maintain" | "unknown";
    progressPercent: number | null;
  };
}) {
  const { t } = useLocale();
  const styles = useStyles();
  const colors = useAnalysisColors();

  return (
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
  );
}

/**
 * The section of the nutrition.
 */
export function NutritionSection({
  nutrition,
  from,
  to,
}: {
  nutrition: NutritionAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const styles = useStyles();

  return (
    <Section title={t("analysis.section.nutrition")}>
      <MetricGrid metrics={nutritionMetrics(locale, nutrition)} />

      {nutrition.caloriesSeries.points.length === 0 ? (
        <AivoText style={styles.emptyText}>{t("analysis.chart.empty")}</AivoText>
      ) : (
        <AivoLineChart
          label={t("analysis.chart.summary", {
            label: t("analysis.chart.caloriesTitle"),
            from,
            to,
          })}
          mode={mode}
          series={[nutrition.caloriesSeries]}
          target={nutrition.targetCalories}
        />
      )}
    </Section>
  );
}

/**
 * The section of the workout.
 */
export function WorkoutSection({
  workout,
  from,
  to,
}: {
  workout: WorkoutAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const styles = useStyles();

  return (
    <Section title={t("analysis.section.workout")}>
      <MetricGrid metrics={workoutMetrics(locale, workout)} />

      {workout.weeklyFrequencySeries.points.length === 0 ? (
        <AivoText style={styles.emptyText}>{t("analysis.chart.empty")}</AivoText>
      ) : (
        <AivoBarChart
          label={t("analysis.chart.summary", {
            label: t("analysis.chart.sessionsTitle"),
            from,
            to,
          })}
          mode={mode}
          series={[workout.weeklyFrequencySeries]}
        />
      )}
    </Section>
  );
}

/**
 * The section of the movement.
 */
export function MovementSection({
  movement,
  from,
  to,
}: {
  movement: MovementAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const styles = useStyles();

  return (
    <Section title={t("analysis.section.movement")}>
      <MetricGrid metrics={movementMetrics(locale, movement)} />

      {movement.qualitySeries.points.length === 0 ? (
        <AivoText style={styles.emptyText}>{t("analysis.chart.empty")}</AivoText>
      ) : (
        <AivoLineChart
          label={t("analysis.chart.summary", {
            label: t("analysis.chart.qualityTitle"),
            from,
            to,
          })}
          mode={mode}
          series={[movement.qualitySeries]}
        />
      )}
    </Section>
  );
}

/**
 * The section of the recovery.
 */
export function RecoverySection({
  recovery,
}: {
  recovery: RecoveryAnalysis;
}) {
  const { locale, t } = useLocale();
  const styles = useStyles();

  return (
    <Section title={t("analysis.section.recovery")}>
      <MetricGrid metrics={recoveryMetrics(locale, recovery)} />

      <AivoText style={styles.metaText}>{t(recoveryKey(recovery.state))}</AivoText>
    </Section>
  );
}

/**
 * The section of the insights.
 */
export function InsightsSection({
  insights,
}: {
  insights: AnalysisInsight[];
}) {
  const { locale, t } = useLocale();
  const styles = useStyles();

  return (
    <Section title={t("analysis.section.insights")}>
      {insights.length === 0 ? (
        <AivoText style={styles.emptyText}>{t("analysis.insights.empty")}</AivoText>
      ) : (
        insights.map((insight) => (
          <View key={insight.id} style={styles.insight} testID="analysis-insight">
            <AivoText style={styles.insightKind}>
              {t(insightTypeKey(insight.type))}
            </AivoText>
            <AivoText style={styles.insightTitle}>{copyText(locale, insight.title)}</AivoText>
            <AivoText style={styles.insightMessage}>{copyText(locale, insight.message)}</AivoText>
          </View>
        ))
      )}
    </Section>
  );
}

/**
 * The section of a single dimension.
 */
export function DimensionSection({
  dimension,
  domain,
}: {
  dimension: AnalysisDimension;
  domain: DimensionDomain;
}) {
  switch (dimension) {
    case "body":
      return domain.body ? (
        <BodySection body={domain.body} from={domain.from} to={domain.to} />
      ) : null;
    case "nutrition":
      return domain.nutrition ? (
        <NutritionSection
          from={domain.from}
          nutrition={domain.nutrition}
          to={domain.to}
        />
      ) : null;
    case "workout":
      return domain.workout ? (
        <WorkoutSection
          from={domain.from}
          to={domain.to}
          workout={domain.workout}
        />
      ) : null;
    case "movement":
      return domain.movement ? (
        <MovementSection
          from={domain.from}
          movement={domain.movement}
          to={domain.to}
        />
      ) : null;
    case "recovery":
      return domain.recovery ? (
        <RecoverySection recovery={domain.recovery} />
      ) : null;
    case "insights":
      return <InsightsSection insights={domain.insights ?? []} />;
  }
}

/**
 * The metrics of a dimension, for a screen that shows only the numbers.
 */
export function dimensionMetricRows(
  locale: Parameters<typeof dimensionMetrics>[0],
  overview: {
    body: BodyAnalysis;
    nutrition: NutritionAnalysis;
    workout: WorkoutAnalysis;
    movement: MovementAnalysis;
    recovery: RecoveryAnalysis;
  },
  dimension: AnalysisDimension,
) {
  if (dimension === "insights") {
    return [];
  }

  return dimensionMetrics(
    locale,
    overview as Parameters<typeof dimensionMetrics>[1],
    dimension,
  );
}

/**
 * The styles of the sections.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
export function useStyles() {
  const colors = useAnalysisColors();

  return useMemo(
    () =>
      StyleSheet.create({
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
          ...Typography.caption,
          color: colors.muted,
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
          ...Typography.caption,
          color: colors.muted,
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
          ...Typography.caption,
          color: colors.brand,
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
          ...Typography.small,
          color: colors.muted,
        },
      }),
    [colors],
  );
}

export { MIN_TOUCH_TARGET };
