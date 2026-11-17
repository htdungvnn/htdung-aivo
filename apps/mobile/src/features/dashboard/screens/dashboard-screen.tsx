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
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { formatNumber } from "@aivo/i18n";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import type { ChartSeries } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";
import { AivoBarChart } from "@/features/analysis/charts/aivo-bar-chart";
import { AivoLineChart } from "@/features/analysis/charts/aivo-line-chart";
import { AivoMeter } from "@/features/analysis/charts/aivo-meter";
import { AivoRing } from "@/features/analysis/charts/aivo-ring";
import { MissionsWidget } from "@/features/missions/components/missions-widget";

import { DASHBOARD_PERIODS } from "../api";
import { BodyMetricSwitch } from "../components/body-metric-switch";
import { useDashboard } from "../hooks/use-dashboard";
import {
  actionKey,
  actionReasonKey,
  actionRoute,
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
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = useDashboardColors();
  const styles = useStyles();
  const {
    dashboard,
    isLoading,
    hasError,
    period,
    setPeriod,
    setBodyMetric,
    reload,
  } = useDashboard();

  /**
   * The sentence a screen reader announces for a ring or a meter row.
   *
   * A missing progress is said as missing, never as zero percent.
   */
  const progressLabel = (label: string, progress: number | null): string =>
    progress === null
      ? `${label}: ${t("dashboard.missing")}`
      : t("dashboard.chart.progressLabel", {
          label,
          percent: number(Math.round(progress * 100)),
        });

  /**
   * A number of the dashboard.
   *
   * The number is formatted with the locale of the interface, so a
   * Vietnamese reader gets `1.234` where an English reader gets `1,234`.
   */
  const number = (value: number): string => formatNumber(locale, value);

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
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="dashboard-error"
          title={t("dashboard.loadFailed")}
        />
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
      {/* The title stands alone: the eyebrow above it said the same words. */}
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
        {/*
          The day against its targets, as three rings: what was eaten, how
          much the user moved and how long they trained. The progress of
          every ring comes from the server.
        */}
        <View style={styles.ringRow} testID="dashboard-today-rings">
          <AivoRing
            accessibilityLabel={progressLabel(
              t("dashboard.card.calories"),
              today.calories.progress,
            )}
            caption={
              today.calories.calorieTarget === null
                ? undefined
                : t("dashboard.chart.ofTarget", {
                    target: `${number(Math.round(today.calories.calorieTarget))} kcal`,
                  })
            }
            label={t("dashboard.card.calories")}
            mode={mode}
            progress={today.calories.progress}
            testID="dashboard-ring-calories"
            value={
              today.calories.consumedCalories === null
                ? "—"
                : number(Math.round(today.calories.consumedCalories))
            }
          />
          <AivoRing
            accessibilityLabel={progressLabel(
              t("dashboard.card.steps"),
              today.activity.progress,
            )}
            caption={
              today.activity.stepGoal === null
                ? undefined
                : t("dashboard.chart.ofTarget", {
                    target: number(today.activity.stepGoal),
                  })
            }
            color={colors.series}
            label={t("dashboard.card.steps")}
            mode={mode}
            progress={today.activity.progress}
            testID="dashboard-ring-steps"
            value={
              today.activity.steps === null ? "—" : number(today.activity.steps)
            }
          />
          <AivoRing
            accessibilityLabel={progressLabel(
              t("dashboard.card.workout"),
              today.workout.progress,
            )}
            caption={t("dashboard.card.minutes")}
            color={colors.accent}
            label={t("dashboard.card.workout")}
            mode={mode}
            progress={today.workout.progress}
            testID="dashboard-ring-workout"
            value={
              today.workout.minutes === null
                ? "—"
                : number(Math.round(today.workout.minutes))
            }
          />
        </View>

        {/*
          The body of the user: the weight and the body mass index. A value
          the data does not support stays missing instead of showing a zero.
        */}
        <View style={styles.metricGrid}>
          <Metric
            label={t("dashboard.body.metric.weight")}
            value={
              body.values.weight === null
                ? t("dashboard.missing")
                : `${number(Math.round(body.values.weight * 10) / 10)} kg`
            }
          />
          <Metric
            label={t("dashboard.body.metric.bmi")}
            value={
              body.values.bmi === null
                ? t("dashboard.missing")
                : number(Math.round(body.values.bmi * 10) / 10)
            }
          />
        </View>

        {today.activity.state !== "ready" ? (
          <AivoText style={styles.emptyText} testID="dashboard-steps-note">
            {today.activity.stepsTracked
              ? t("dashboard.steps.insufficient")
              : today.activity.stepGoal === null
                ? // Without a goal the sentence read "the goal is — steps".
                  t("dashboard.steps.notTrackedNoGoal")
                : t("dashboard.steps.notTracked", {
                    goal: number(today.activity.stepGoal),
                  })}
          </AivoText>
        ) : null}
      </Section>

      <Section title={t("dashboard.score.title")}>
        {/*
          The score as a ring out of 100, and next to it what shaped it. A
          component that could not be calculated stays an empty track, as
          the server leaves it out of the score.
        */}
        <View style={styles.scoreRow}>
          <AivoRing
            accessibilityLabel={
              dashboard.score.score === null
                ? `${t("dashboard.score.title")}: ${t("dashboard.missing")}`
                : `${t("dashboard.score.title")}: ${number(dashboard.score.score)} / 100`
            }
            caption="/ 100"
            label={t("dashboard.score.title")}
            mode={mode}
            progress={
              dashboard.score.score === null ? null : dashboard.score.score / 100
            }
            size={120}
            strokeWidth={11}
            testID="dashboard-score-ring"
            value={
              dashboard.score.score === null ? "—" : number(dashboard.score.score)
            }
          />

          {/* Without a component, the title would announce an empty list. */}
          {dashboard.score.components.length === 0 ? null : (
          <View style={styles.scoreComponents}>
            <AivoText style={styles.chartTitle}>
              {t("dashboard.score.components")}
            </AivoText>
            <AivoMeter
              mode={mode}
              rows={dashboard.score.components.map((component) => {
                const name = t(
                  `dashboard.score.component.${component.id}` as TranslationKey,
                );
                return {
                  id: component.id,
                  label: name,
                  progress: component.value,
                  valueText:
                    component.value === null
                      ? "—"
                      : `${number(Math.round(component.value * 100))}%`,
                  accessibilityLabel: progressLabel(name, component.value),
                };
              })}
              testID="dashboard-score-components"
            />
          </View>
          )}
        </View>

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
              : `${number(Math.round(goal.progressPercent * 100))}%`}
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

        {/*
          The switch lets the user read the weight or the body mass index.
          The server decides which one the chart shows, so the switch only
          offers a metric the data of the user supports.
        */}
        <BodyMetricSwitch
          available={body.availableMetrics}
          onSelect={setBodyMetric}
          selected={body.metric}
        />

        {body.series.points.length === 0 ? (
          <AivoText style={styles.emptyText}>{t("dashboard.empty")}</AivoText>
        ) : (
          <AivoLineChart
            label={
              body.metric === "bmi"
                ? t("dashboard.body.metric.bmi")
                : t("dashboard.body.title")
            }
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
            value={number(workout.sessionsThisWeek)}
          />
          <Metric
            label={t("dashboard.workout.minutesThisWeek")}
            value={number(Math.round(workout.minutesThisWeek))}
          />
          <Metric
            label={t("dashboard.workout.planned")}
            value={
              workout.plannedSessionsThisWeek === null
                ? t("dashboard.missing")
                : number(workout.plannedSessionsThisWeek)
            }
          />
          <Metric
            label={t("dashboard.goal.progress")}
            value={
              workout.completionRate === null
                ? t("dashboard.missing")
                : `${number(Math.round(workout.completionRate * 100))}%`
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

        {/*
          The minutes of every day, as an area: the number of sessions says
          how often the user trained, the minutes say how much.
        */}
        {hasValues(workout.durationSeries) ? (
          <>
            <AivoText style={styles.chartTitle}>
              {t("dashboard.workout.durationTitle")}
            </AivoText>
            <AivoLineChart
              area
              label={t("dashboard.workout.durationTitle")}
              mode={mode}
              series={[workout.durationSeries]}
            />
          </>
        ) : null}
      </Section>

      <Section title={t("dashboard.section.nutrition")}>
        {/*
          The macros on one scale: every track fills up to its own target,
          so protein, carbs and fat compare at a glance. The progress of each
          macro comes from the server.
        */}
        <AivoText style={styles.chartTitle}>{t("dashboard.nutrition.macros")}</AivoText>
        <AivoMeter
          mode={mode}
          rows={nutrition.macros.map((macro) => {
            const name = t(macroKey(macro.id));
            return {
              id: macro.id,
              label: name,
              progress: macro.progress,
              valueText:
                macro.consumed === null
                  ? t("dashboard.missing")
                  : macro.target === null
                    ? `${number(Math.round(macro.consumed))} g`
                    : t("dashboard.chart.valueOfTarget", {
                        value: number(Math.round(macro.consumed)),
                        target: number(Math.round(macro.target)),
                        unit: "g",
                      }),
              accessibilityLabel: progressLabel(name, macro.progress),
            };
          })}
          testID="dashboard-macros"
        />

        <View style={styles.metricGrid}>
          <Metric
            label={t("dashboard.nutrition.adherence")}
            value={
              nutrition.calorieAdherence === null
                ? t("dashboard.missing")
                : `${number(Math.round(nutrition.calorieAdherence * 100))}%`
            }
          />
          <Metric
            label={t("dashboard.nutrition.proteinAdherence")}
            value={
              nutrition.proteinAdherence === null
                ? t("dashboard.missing")
                : `${number(Math.round(nutrition.proteinAdherence * 100))}%`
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

        {hasValues(nutrition.proteinSeries) ? (
          <>
            <AivoText style={styles.chartTitle}>
              {t("dashboard.nutrition.proteinTitle")}
            </AivoText>
            <AivoLineChart
              area
              label={t("dashboard.nutrition.proteinTitle")}
              mode={mode}
              series={[nutrition.proteinSeries]}
            />
          </>
        ) : null}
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
              {t(
                actionReasonKey(action.kind, action.values),
                actionValues(action.values),
              )}
            </AivoText>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.navigate(actionRoute(action.kind) as never)}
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
 * True when a series has at least one measured value.
 *
 * A series of days without a measurement draws an empty chart, so the chart
 * is left out instead.
 */
function hasValues(series: ChartSeries): boolean {
  // A volume of zero every day (no minute trained, no gram of protein) is
  // an empty chart too: a flat area at zero says nothing the card above it
  // does not already say.
  return series.points.some((point) => point.value !== null && point.value > 0);
}

/** The label of a macro. */
function macroKey(id: "protein" | "carbohydrates" | "fat"): TranslationKey {
  switch (id) {
    case "protein":
      return "dashboard.card.protein";
    case "carbohydrates":
      return "dashboard.card.carbohydrates";
    default:
      return "dashboard.card.fat";
  }
}

/**
 * One section of the dashboard.
 */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Panel title={title}>
      {children}
    </Panel>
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
          ...Typography.eyebrow,
          color: colors.muted,
        },
        title: {
          ...Typography.title,
          color: colors.ink,
        },
        mutedText: {
          ...Typography.small,
          color: colors.muted,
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
          ...Typography.caption,
          fontWeight: "700",
          color: colors.muted,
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
          ...Typography.caption,
          color: colors.muted,
        },
        metricValue: {
          ...Typography.subheading,
          fontWeight: "700",
          color: colors.ink,
          marginTop: 2,
        },
        ringRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          gap: DashboardSpacing.sm,
        },
        scoreRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: DashboardSpacing.lg,
        },
        scoreComponents: {
          flex: 1,
          gap: DashboardSpacing.sm,
        },
        chartTitle: {
          ...Typography.small,
          fontWeight: "600",
          color: colors.ink,
        },
        emptyText: {
          ...Typography.small,
          color: colors.muted,
        },
        metaText: {
          ...Typography.caption,
          color: colors.muted,
        },
        progressHeader: {
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: DashboardSpacing.md,
        },
        progressLabel: {
          ...Typography.body,
          fontWeight: "600",
          color: colors.ink,
        },
        progressValue: {
          ...Typography.subheading,
          fontWeight: "700",
          color: colors.ink,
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
          ...Typography.body,
          color: colors.ink,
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
          ...Typography.body,
          fontWeight: "600",
          color: colors.ink,
        },
        insightMessage: {
          ...Typography.small,
          color: colors.muted,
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
          ...Typography.body,
          fontWeight: "700",
          color: colors.ink,
        },
        recommendationReason: {
          ...Typography.small,
          color: colors.muted,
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
          ...Typography.small,
          fontWeight: "700",
          color: colors.onBrand,
        },
      }),
    [colors],
  );
}
