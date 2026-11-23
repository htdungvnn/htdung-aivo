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
import { Ionicons } from "@expo/vector-icons";

import {
  ANALYSIS_DIMENSIONS,
  mobileDimensionKey,
  periodKey,
  reportOf,
} from "@aivo/analysis-content";
import { copyText } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { Typography } from "@/constants/typography";
import { AivoBarChart } from "@/features/analysis/charts/aivo-bar-chart";
import { AivoLineChart } from "@/features/analysis/charts/aivo-line-chart";
import { AssistantEyebrow, AssistantHeader } from "@/features/coach/assistant/components/assistant-header";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { ANALYSIS_PERIODS } from "../api";
import { ReportCard } from "../components/report-card";
import { ReportChart } from "../components/report-chart";
import { ReportGauge } from "../components/report-gauge";
import { ReportInsight } from "../components/report-insight";
import { ReportTile } from "../components/report-tile";
import { useAnalysis } from "../hooks/use-analysis";
import { AnalysisRadius, AnalysisSpacing } from "../scale";
import { MIN_TOUCH_TARGET, useAnalysisColors } from "../theme";

/**
 * The analysis screen.
 *
 * The screen is a report of what the data shows. Every number comes from the
 * server, and a metric that could not be calculated is shown as missing
 * instead of as a zero.
 *
 * The screen is the second view of the AI assistant, next to the chat, so it
 * carries the deep forest field of the app, the same direction as the Home
 * page and the Plan page.
 */
export function AnalysisScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { locale, t } = useLocale();
  const colors = useAnalysisColors();
  const { overview, isLoading, hasError, period, setPeriod, reload } =
    useAnalysis();

  /**
   * The report of the overview.
   *
   * The view model of the shared package turns the numbers of the server
   * into the numbers of the screen, so the screen never calculates a metric
   * of its own.
   */
  const report = useMemo(
    () => (overview ? reportOf(locale, overview) : null),
    [locale, overview],
  );

  /*
   * The overview is the second view at the root of the AI assistant, next to
   * the chat. The tabs are fixed above every state of the screen, so the
   * user can always go back to the chat, even while the analysis loads or
   * failed to load.
   */
  if (isLoading && !overview) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.canvas }]}>
        <AssistantHeader />
        <View style={[styles.screen, styles.centered]}>
          <ActivityIndicator color={colors.brand} />
          <AivoText style={styles.mutedText}>{t("analysis.loading")}</AivoText>
        </View>
      </View>
    );
  }

  if (hasError && !overview) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.canvas }]}>
        <AssistantHeader />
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
      </View>
    );
  }

  if (!overview || !report) {
    return null;
  }

  const body = report.body;
  const nutrition = report.nutrition;
  const workout = report.workout;

  return (
    <View style={[styles.screen, { backgroundColor: colors.canvas }]}>
      <AssistantHeader />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: TABBED_CONTENT_TOP,
            paddingBottom: insets.bottom + AnalysisSpacing.xxl,
          },
        ]}
        style={styles.screen}
      >
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <AssistantEyebrow testID="analysis-eyebrow">
              {t("analysis.eyebrow")}
            </AssistantEyebrow>

            <View
              style={[styles.synced, { backgroundColor: colors.surfaceHigh }]}
              testID="analysis-synced"
            >
              <View style={[styles.syncedDot, { backgroundColor: colors.brand }]} />
              <AivoText style={[styles.syncedText, { color: colors.brand }]}>
                {t("analysis.synced")}
              </AivoText>
            </View>
          </View>

          <View style={styles.heroTitleRow}>
            <AivoText style={[styles.title, { color: colors.ink }]}>
              {t("analysis.subtitle")}
            </AivoText>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/coach/reports")}
              style={[styles.tune, { backgroundColor: colors.surfaceHigh }]}
              testID="analysis-open-reports"
            >
              <Ionicons color={colors.ink} name="options" size={16} />
            </Pressable>
          </View>
        </View>

        {/* The period of the report and the mode of the report. */}
        <View style={styles.controls}>
          <View
            accessibilityLabel={t("analysis.title")}
            accessibilityRole="tablist"
            style={[styles.pillTrack, { backgroundColor: colors.surfaceHigh }]}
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

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/coach/streak")}
            style={[styles.pillTrack, { backgroundColor: colors.surface }]}
            testID="analysis-open-streak"
          >
            <AivoText style={[styles.pillText, { color: colors.muted }]}>
              {t("analysis.mode.streak")}
            </AivoText>
          </Pressable>
        </View>

        {hasError ? (
          <Pressable
            accessibilityRole="button"
            onPress={reload}
            style={[styles.notice, { backgroundColor: colors.surface }]}
            testID="analysis-error"
          >
            <AivoText style={[styles.noticeText, { color: colors.muted }]}>
              {t("analysis.loadFailed")}
            </AivoText>
          </Pressable>
        ) : null}

        {/* The subject of every dimension of the analysis. */}
        <View
          accessibilityLabel={t("mobile.analysis.open")}
          accessibilityRole="tablist"
          style={styles.dimensions}
          testID="analysis-dimensions"
        >
          {ANALYSIS_DIMENSIONS.map((dimension) => (
            <Pressable
              accessibilityRole="button"
              key={dimension}
              onPress={() =>
                router.push({
                  pathname: "/coach/analysis/[dimension]",
                  params: { dimension },
                })
              }
              style={[styles.dimension, { backgroundColor: colors.surfaceHigh }]}
              testID={`analysis-dimension-${dimension}`}
            >
              <AivoText style={[styles.dimensionText, { color: colors.muted }]}>
                {t(mobileDimensionKey(dimension))}
              </AivoText>
            </Pressable>
          ))}
        </View>

        {/* KHỐI 1: CƠ THỂ & CHỈ SỐ */}
        <ReportCard
          icon="scale"
          note={t("analysis.body.updated", {
            time: t("analysis.metric.completeness"),
          })}
          testID="analysis-body-block"
          title={t("analysis.section.body")}
          trailing={
            body.target !== null ? (
              <View
                style={[styles.badge, { backgroundColor: colors.surfaceHigh }]}
              >
                <AivoText style={[styles.badgeText, { color: colors.brand }]}>
                  {t("analysis.body.target", {
                    weight: body.target,
                  })}
                </AivoText>
              </View>
            ) : null
          }
        >
          <View style={styles.grid}>
            <ReportTile
              highlight
              label={t("analysis.metric.weight")}
              note={
                body.metrics[0].noteKey && body.metrics[0].noteVars
                  ? t(body.metrics[0].noteKey, body.metrics[0].noteVars)
                  : undefined
              }
              testID="analysis-body-weight"
              unit={body.metrics[0].unit}
              value={body.metrics[0].value}
            />

            <ReportTile
              label={t("analysis.metric.weightChange")}
              note={
                body.metrics[1].noteKey
                  ? t(body.metrics[1].noteKey, body.metrics[1].noteVars)
                  : undefined
              }
              testID="analysis-body-change"
              unit={body.metrics[1].unit}
              value={body.metrics[1].value}
            />

            <ReportTile
              highlight
              label={t("analysis.metric.bmi")}
              note={t("analysis.body.normal")}
              testID="analysis-body-bmi"
              value={body.metrics[2].value}
            />

            <ReportTile
              label={t("analysis.metric.movingAverage")}
              note={t("analysis.body.weekData", {
                percent: Math.round(body.completeness * 100),
              })}
              testID="analysis-body-average"
              unit={body.metrics[3].unit}
              value={body.metrics[3].value}
            />
          </View>

          <ReportChart
            caption={
              body.target === null ? undefined : t("analysis.body.target", {
                weight: body.target,
              })
            }
            legend={{ color: colors.brand, label: t("analysis.body.trend") }}
            testID="analysis-body-chart"
            title={t("analysis.body.trend")}
          >
            {overview.body.weightSeries.points.length === 0 ? (
              <AivoText style={[styles.empty, { color: colors.muted }]}>
                {t("analysis.chart.empty")}
              </AivoText>
            ) : (
              <BodyWeightChart overview={overview} />
            )}
          </ReportChart>
        </ReportCard>

        {/* KHỐI 2: DINH DƯỠNG & CALO */}
        <ReportCard
          icon="restaurant"
          note={
            nutrition.targetCalories === null
              ? undefined
              : t("analysis.nutrition.target", {
                  calories: nutrition.targetCalories,
                })
          }
          testID="analysis-nutrition-block"
          title={t("analysis.section.nutrition")}
          trailing={
            <AivoText style={[styles.trailing, { color: colors.muted }]}>
              {t("analysis.nutrition.records", {
                days: nutrition.trackedDays,
                total: nutrition.expectedDays,
              })}
            </AivoText>
          }
        >
          <View style={styles.calorieRow}>
            <View style={styles.calorieText}>
              <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
                {t("analysis.nutrition.averageIntake")}
              </AivoText>

              <View style={styles.calorieValueRow}>
                <AivoText style={[styles.calorieValue, { color: colors.ink }]}>
                  {nutrition.averageCalories ?? t("analysis.missing")}
                </AivoText>

                {nutrition.targetCalories !== null ? (
                  <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
                    {t("analysis.nutrition.ofTarget", {
                      target: nutrition.targetCalories,
                    })}
                  </AivoText>
                ) : null}
              </View>
            </View>

            <ReportGauge
              label={t("analysis.nutrition.averageIntake")}
              progress={nutrition.progress}
              testID="analysis-nutrition-gauge"
              value={
                nutrition.progress === null
                  ? "—"
                  : `${Math.round(nutrition.progress * 100)}%`
              }
            />
          </View>

          <ReportChart
            caption={
              nutrition.targetCalories === null
                ? undefined
                : t("analysis.nutrition.standard", {
                    calories: nutrition.targetCalories,
                  })
            }
            title={t("analysis.nutrition.weeklyChart")}
            testID="analysis-nutrition-chart"
          >
            {overview.nutrition.caloriesSeries.points.length === 0 ? (
              <AivoText style={[styles.empty, { color: colors.muted }]}>
                {t("analysis.chart.empty")}
              </AivoText>
            ) : (
              <NutritionChart overview={overview} />
            )}
          </ReportChart>

          <View style={styles.grid}>
            <ReportTile
              label={t("analysis.nutrition.calorieProgress")}
              note={
                nutrition.calorieAdherence === null
                  ? undefined
                  : t("analysis.nutrition.days", {
                      count: Math.round(
                        nutrition.calorieAdherence * nutrition.trackedDays,
                      ),
                      total: nutrition.trackedDays,
                    })
              }
              testID="analysis-nutrition-calorie-adherence"
              value={
                nutrition.calorieAdherence === null
                  ? null
                  : `${Math.round(nutrition.calorieAdherence * 100)}%`
              }
            />

            <ReportTile
              label={t("analysis.nutrition.proteinProgress")}
              note={
                nutrition.proteinAdherence === null
                  ? undefined
                  : t("analysis.nutrition.needsMore")
              }
              testID="analysis-nutrition-protein-adherence"
              value={
                nutrition.proteinAdherence === null
                  ? null
                  : `${Math.round(nutrition.proteinAdherence * 100)}%`
              }
            />
          </View>
        </ReportCard>

        {/* KHỐI 3: TẬP LUYỆN & HỒI PHỤC */}
        <ReportCard
          icon="barbell"
          note={t("analysis.workout.week", { count: workout.sessions })}
          testID="analysis-workout-block"
          title={t("analysis.section.workout")}
          trailing={
            <View
              style={[styles.badge, { backgroundColor: colors.surfaceHigh }]}
            >
              <Ionicons color={colors.tertiary} name="checkmark" size={12} />
              <AivoText style={[styles.badgeText, { color: colors.tertiary }]}>
                {t("analysis.workout.reliability")}
              </AivoText>
            </View>
          }
        >
          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
                {t("analysis.workout.planCompletion")}
              </AivoText>

              <AivoText style={[styles.progressValue, { color: colors.brand }]}>
                {workout.completion === null
                  ? t("analysis.missing")
                  : t("analysis.workout.planCount", {
                      percent: Math.round(workout.completion * 100),
                      done: workout.sessions,
                      total: workout.plannedSessions ?? workout.sessions,
                    })}
              </AivoText>
            </View>

            <View
              accessibilityRole="progressbar"
              accessibilityValue={{
                min: 0,
                max: 100,
                now:
                  workout.completion === null
                    ? 0
                    : Math.round(workout.completion * 100),
              }}
              style={[
                styles.progressTrack,
                { backgroundColor: colors.surfaceLowest },
              ]}
              testID="analysis-workout-progress"
            >
              {workout.completion !== null && workout.completion > 0 ? (
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: colors.brand,
                      width: `${Math.min(100, Math.round(workout.completion * 100))}%`,
                    },
                  ]}
                />
              ) : null}
            </View>
          </View>

          <View style={styles.statRow}>
            <ReportTile
              label={t("analysis.workout.sessions")}
              testID="analysis-workout-sessions"
              value={`${workout.sessions}`}
            />

            <ReportTile
              label={t("analysis.workout.duration")}
              testID="analysis-workout-duration"
              value={`${workout.minutes}`}
            />

            <ReportTile
              label={t("analysis.workout.load")}
              testID="analysis-workout-load"
              value={`${workout.load}`}
            />
          </View>

          <View
            style={[styles.recovery, { backgroundColor: colors.surfaceHigh }]}
            testID="analysis-recovery-strip"
          >
            <View
              style={[styles.recoveryIcon, { backgroundColor: colors.surface }]}
            >
              <Ionicons color={colors.brand} name="battery-charging" size={16} />
            </View>

            <View style={styles.recoveryText}>
              <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
                {t("analysis.workout.recoveryState")}
              </AivoText>
              <AivoText style={[styles.recoveryValue, { color: colors.ink }]}>
                {t(workout.recoveryStateKey)}
              </AivoText>
            </View>

            <View
              style={[styles.recoveryBadge, { backgroundColor: colors.surface }]}
            >
              <AivoText style={[styles.recoveryBadgeText, { color: colors.brand }]}>
                {t("analysis.workout.readyToTrain")}
              </AivoText>
            </View>
          </View>
        </ReportCard>

        {/* KHỐI 4: NHẬN XÉT CỦA TRỢ LÝ AI */}
        <ReportCard
          icon="sparkles"
          note={t("analysis.section.insights")}
          testID="analysis-insights-block"
          title={t("analysis.insights.title")}
          trailing={
            <Ionicons color={colors.brand} name="hardware-chip" size={18} />
          }
        >
          {overview.insights.length === 0 ? (
            <AivoText style={[styles.empty, { color: colors.muted }]}>
              {t("analysis.insights.empty")}
            </AivoText>
          ) : (
            <View style={styles.insights}>
              {overview.insights.map((insight) => (
                <ReportInsight
                  key={insight.id}
                  kind={insight.type}
                  message={copyText(locale, insight.message)}
                  testID="analysis-insight"
                  title={copyText(locale, insight.title)}
                />
              ))}
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/coach/chat",
                params: { question: t("analysis.insights.askCtaDefault") },
              })
            }
            style={[styles.askButton, { backgroundColor: colors.surfaceHigh }]}
            testID="analysis-ask-ai"
          >
            <Ionicons color={colors.brand} name="chatbubble" size={16} />
            <AivoText style={[styles.askText, { color: colors.brand }]}>
              {t("analysis.insights.askCta", {
                question: t("analysis.insights.askCtaDefault"),
              })}
            </AivoText>
          </Pressable>
        </ReportCard>
      </ScrollView>
    </View>
  );
}

/**
 * The chart of the weight of the period.
 */
function BodyWeightChart({ overview }: { overview: NonNullable<ReturnType<typeof useAnalysis>["overview"]> }) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = useAnalysisColors();

  return (
    <AivoLineChart
      color={colors.brand}
      height={128}
      label={t("analysis.body.trend")}
      mode={mode}
      series={[overview.body.weightSeries]}
      target={overview.body.targetWeightKg}
    />
  );
}

/**
 * The chart of the calories of the period.
 */
function NutritionChart({ overview }: { overview: NonNullable<ReturnType<typeof useAnalysis>["overview"]> }) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = useAnalysisColors();

  return (
    <AivoBarChart
      color={colors.brand}
      height={112}
      label={t("analysis.nutrition.weeklyChart")}
      mode={mode}
      series={[overview.nutrition.caloriesSeries]}
    />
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
  const colors = useAnalysisColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.pill, active ? { backgroundColor: colors.brand } : null]}
      testID={`analysis-period-${label}`}
    >
      <AivoText
        style={[
          styles.pillText,
          { color: active ? colors.onBrand : colors.muted },
        ]}
      >
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The styles of the analysis screen.
 *
 * The colors follow the forest field of the app, so the stylesheet is
 * rebuilt when the visitor switches between the dark and the light theme.
 */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    gap: AnalysisSpacing.md,
    paddingHorizontal: AnalysisSpacing.xl,
  },
  content: {
    paddingHorizontal: AnalysisSpacing.lg,
    gap: AnalysisSpacing.md,
  },
  hero: {
    gap: AnalysisSpacing.xs,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AnalysisSpacing.sm,
  },
  heroTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AnalysisSpacing.sm,
  },
  synced: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: AnalysisRadius.pill,
    paddingHorizontal: AnalysisSpacing.sm,
    paddingVertical: 3,
  },
  syncedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncedText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  title: {
    ...Typography.title,
  },
  mutedText: {
    ...Typography.small,
  },
  tune: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AnalysisSpacing.sm,
  },
  pillTrack: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: AnalysisRadius.pill,
    padding: 2,
    gap: 2,
  },
  pill: {
    minHeight: 32,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: AnalysisSpacing.md,
    borderRadius: AnalysisRadius.pill,
  },
  pillText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  dimensions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: AnalysisSpacing.sm,
  },
  dimension: {
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: AnalysisSpacing.md,
    borderRadius: AnalysisRadius.pill,
  },
  dimensionText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: AnalysisSpacing.sm,
  },
  statRow: {
    flexDirection: "row",
    gap: AnalysisSpacing.sm,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: AnalysisRadius.sm,
    paddingHorizontal: AnalysisSpacing.sm,
    paddingVertical: 3,
  },
  badgeText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  trailing: {
    ...Typography.caption,
  },
  calorieRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AnalysisSpacing.md,
    backgroundColor: "transparent",
  },
  calorieText: {
    flex: 1,
    gap: 2,
  },
  calorieValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  calorieValue: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  tileLabel: {
    ...Typography.caption,
  },
  empty: {
    ...Typography.small,
  },
  progressCard: {
    backgroundColor: "transparent",
    gap: AnalysisSpacing.sm,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AnalysisSpacing.sm,
  },
  progressValue: {
    ...Typography.caption,
    fontWeight: "700",
  },
  progressTrack: {
    height: 10,
    borderRadius: AnalysisRadius.pill,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: AnalysisRadius.pill,
  },
  recovery: {
    flexDirection: "row",
    alignItems: "center",
    gap: AnalysisSpacing.md,
    borderRadius: AnalysisRadius.lg,
    padding: AnalysisSpacing.md,
  },
  recoveryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  recoveryText: {
    flex: 1,
    gap: 2,
  },
  recoveryValue: {
    ...Typography.small,
    fontWeight: "700",
  },
  recoveryBadge: {
    borderRadius: AnalysisRadius.pill,
    paddingHorizontal: AnalysisSpacing.sm,
    paddingVertical: 4,
  },
  recoveryBadgeText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  insights: {
    gap: AnalysisSpacing.sm,
  },
  askButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: AnalysisSpacing.sm,
    borderRadius: AnalysisRadius.lg,
    paddingHorizontal: AnalysisSpacing.md,
    paddingVertical: AnalysisSpacing.sm,
  },
  askText: {
    ...Typography.label,
    fontWeight: "700",
    flexShrink: 1,
  },
  notice: {
    borderRadius: AnalysisRadius.lg,
    padding: AnalysisSpacing.md,
  },
  noticeText: {
    ...Typography.caption,
  },
  retryButton: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: AnalysisSpacing.xl,
    borderRadius: AnalysisRadius.pill,
    backgroundColor: "#10B981",
  },
  retryButtonText: {
    color: "#003824",
    fontSize: 15,
    fontWeight: "700",
  },
});
