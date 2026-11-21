import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  copyText,
  copyTextList,
  formatNumber,
  formatWeight,
  shortDateLabel,
  weeklyComparisonLabel,
  weeklyFocusKindKey,
  weeklyInsightKindKey,
  weeklyMetricLabel,
  weeklyMetricValue,
  weeklyRecoveryInputKey,
  weeklyRecoveryStateKey,
  type TranslationKey,
} from "@aivo/i18n";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useWeeklyReport } from "../hooks/use-weekly-reports";

/**
 * The weekly report of a week.
 *
 * The screen renders the report the API built: every number, every
 * comparison and every state comes from the server, so the mobile app and
 * the web app always tell the same story. A metric that was never recorded
 * is shown as missing, never as a zero.
 */
export function WeeklyReportScreen({ reportId }: { reportId: string }) {
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const router = useRouter();
  const { report, isLoading, hasError, reload } = useWeeklyReport(reportId);

  if (isLoading && !report) {
    return (
      <View
        style={[styles.screen, styles.centered, { backgroundColor: colors.canvas }]}
        testID="weekly-report"
      >
        <ActivityIndicator color={colors.accent} />
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("weeklyReport.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !report) {
    return (
      <View
        style={[
          styles.screen,
          { backgroundColor: colors.canvas, paddingTop: insets.top + 24 },
        ]}
        testID="weekly-report"
      >
        <ScreenHeader eyebrow={t("analysis.title")} title={t("weeklyReport.loadFailed")} />

        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={[styles.retry, { borderColor: colors.line }]}
          testID="weekly-report-retry"
        >
          <AivoText style={[styles.retryText, { color: colors.ink }]}>
            {t("common.tryAgain")}
          </AivoText>
        </Pressable>
      </View>
    );
  }

  if (!report) {
    return null;
  }

  const {
    overview,
    goal,
    workout,
    nutrition,
    activity,
    recovery,
    missions,
    body,
    content,
    score,
    depth,
    isFirstReport,
  } = report;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
      style={[styles.screen, { backgroundColor: colors.canvas, paddingTop: 0 }]}
      testID="weekly-report"
    >
      {/* A pushed screen always has a way back. */}
      <ScreenHeader
        eyebrow={t("weeklyReport.week", {
          from: shortDateLabel(locale, report.periodStart),
          to: shortDateLabel(locale, report.periodEnd),
        })}
        title={copyText(locale, content.headline)}
      />

      <AivoText style={[styles.body, { color: colors.muted }]}>
        {copyTextList(locale, content.summary)}
      </AivoText>

      {isFirstReport ? (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("weeklyReport.firstWeek.hint")}
        </AivoText>
      ) : null}

      <Section title={t("weeklyReport.score")}>
        <AivoText style={[styles.score, { color: colors.ink }]}>
          {score.score === null ? t("weeklyReport.missing") : score.score}
          {score.score === null ? null : (
            <AivoText style={[styles.scoreMax, { color: colors.muted }]}> /100</AivoText>
          )}
        </AivoText>

        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("weeklyReport.score.hint")}
        </AivoText>

        {/*
          Every component is named in the language of the user. The row used
          to print the raw id ("workout", "nutrition") inside the report.
        */}
        {score.components.map((component) => (
          <MetricRow
            key={component.id}
            label={t(`weeklyReport.score.component.${component.id}` as TranslationKey)}
            value={
              component.value === null
                ? t("weeklyReport.missing")
                : `${formatNumber(locale, Math.round(component.value * 100))}%`
            }
          />
        ))}
      </Section>

      <Section title={t("weeklyReport.section.OVERVIEW")}>
        {overview.map((metric) => {
          const trend = weeklyComparisonLabel(locale, metric);

          return (
            <MetricRow
              key={metric.id}
              label={weeklyMetricLabel(locale, metric)}
              sublabel={trend}
              value={weeklyMetricValue(locale, metric)}
            />
          );
        })}
      </Section>

      <Section title={t("weeklyReport.section.GOAL")}>
        <AivoText style={[styles.body, { color: colors.ink }]}>
          {goal.progressPercent === null
            ? t("weeklyReport.missing")
            : t("weeklyReport.goal.progress", {
                percent: Math.round(goal.progressPercent * 100),
              })}
        </AivoText>

        <MetricRow
          label={t("weeklyReport.goal.startWeight")}
          value={
            goal.startWeightKg === null
              ? t("weeklyReport.missing")
              : t("weeklyReport.goal.startWeight", {
                  weight: formatWeight(locale, goal.startWeightKg),
                })
          }
        />

        <MetricRow
          label={t("weeklyReport.goal.currentWeight")}
          value={
            goal.currentWeightKg === null
              ? t("weeklyReport.missing")
              : t("weeklyReport.goal.currentWeight", {
                  weight: formatWeight(locale, goal.currentWeightKg),
                })
          }
        />

        <MetricRow
          label={t("weeklyReport.body.completeness", {
            percent: Math.round(body.dataCompleteness * 100),
          })}
          value={`${Math.round(body.dataCompleteness * 100)}%`}
        />
      </Section>

      <Section title={t("weeklyReport.section.TRAINING")}>
        <MetricRow
          label={t("weeklyReport.metric.workout.sessions")}
          value={t("weeklyReport.workout.sessions", {
            completed: workout.completedSessions,
            planned: workout.plannedSessions ?? "—",
          })}
        />

        <MetricRow
          label={t("weeklyReport.metric.workout.minutes")}
          value={t("weeklyReport.workout.duration", {
            minutes: workout.durationMinutes,
          })}
        />

        <MetricRow
          label={t("weeklyReport.workout.missed", { count: 0 })}
          value={
            workout.missedSessions === null
              ? t("weeklyReport.missing")
              : t("weeklyReport.workout.missed", {
                  count: workout.missedSessions,
                })
          }
        />
      </Section>

      <Section title={t("weeklyReport.section.NUTRITION")}>
        <MetricRow
          label={t("weeklyReport.metric.nutrition.calories")}
          value={
            nutrition.averageCalories === null
              ? t("weeklyReport.missing")
              : `${Math.round(nutrition.averageCalories)} kcal`
          }
        />

        <MetricRow
          label={t("weeklyReport.metric.nutrition.protein")}
          value={
            nutrition.averageProteinGrams === null
              ? t("weeklyReport.missing")
              : `${Math.round(nutrition.averageProteinGrams)} g`
          }
        />

        <MetricRow
          label={t("weeklyReport.nutrition.logged", {
            logged: nutrition.loggedDays,
            expected: nutrition.expectedDays,
          })}
          value={`${nutrition.loggedDays}/${nutrition.expectedDays}`}
        />

        <MetricRow
          label={t("weeklyReport.nutrition.daysWithinTarget", { count: 0 })}
          value={
            nutrition.calorieAdherence === null
              ? t("weeklyReport.missing")
              : `${Math.round(nutrition.calorieAdherence * 100)}%`
          }
        />
      </Section>

      <Section title={t("weeklyReport.section.ACTIVITY")}>
        <MetricRow
          label={t("weeklyReport.metric.activity.steps")}
          value={
            activity.steps === null
              ? t("weeklyReport.missing")
              : formatNumber(locale, activity.steps)
          }
        />

        <MetricRow
          label={t("weeklyReport.section.ACTIVITY")}
          value={
            activity.averageDailySteps === null
              ? t("weeklyReport.missing")
              : formatNumber(locale, activity.averageDailySteps)
          }
        />
      </Section>

      <Section title={t("weeklyReport.section.RECOVERY")}>
        <AivoText style={[styles.body, { color: colors.ink }]}>
          {t(weeklyRecoveryStateKey(recovery.state))}
        </AivoText>

        <MetricRow
          label={t("weeklyReport.unit.min")}
          value={
            recovery.averageSleepMinutes === null
              ? t("weeklyReport.missing")
              : `${Math.round(recovery.averageSleepMinutes)} ${t("weeklyReport.unit.min")}`
          }
        />

        {recovery.missingInputs.length > 0 ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("weeklyReport.recovery.missingInputs", {
              inputs: recovery.missingInputs
                .map((input) => t(weeklyRecoveryInputKey(input)))
                .join(", "),
            })}
          </AivoText>
        ) : null}
      </Section>

      <Section title={t("weeklyReport.section.MISSIONS")}>
        <MetricRow
          label={t("weeklyReport.missions.completed", {
            completed: missions.completedMissions,
            total: missions.totalMissions,
          })}
          value={`${missions.completedMissions}/${missions.totalMissions}`}
        />

        <MetricRow
          label={t("weeklyReport.missions.perfectDays", { count: missions.perfectDays })}
          value={`${missions.perfectDays}`}
        />

        <MetricRow
          label={t("weeklyReport.metric.streak.days")}
          value={t("weeklyReport.missions.streak", {
            days: missions.currentStreak,
          })}
        />
      </Section>

      {/*
        The Free plan keeps a weekly report, so nothing is refused here. The
        panel is the prompt of the depth: it shows what the paid plan adds,
        at the place where the user understands the value.
      */}
      {depth === "BASIC" ? (
        <View
          style={[
            styles.section,
            { backgroundColor: colors.surface, borderColor: colors.line },
          ]}
          testID="weekly-report-depth"
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("weeklyReport.depth.basic.title")}
          </AivoText>

          <AivoText style={[styles.body, { color: colors.muted }]}>
            {t("weeklyReport.depth.basic.body")}
          </AivoText>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate("/profile/subscription")}
            style={[styles.retry, { borderColor: colors.line }]}
            testID="weekly-report-depth-action"
          >
            <AivoText style={[styles.retryText, { color: colors.ink }]}>
              {t("weeklyReport.depth.basic.cta")}
            </AivoText>
          </Pressable>
        </View>
      ) : null}

      {content.highlight ? (
        <Section title={t("weeklyReport.section.ACHIEVEMENTS")}>
          <AivoText style={[styles.body, { color: colors.ink }]}>
            {copyText(locale, content.highlight.message)}
          </AivoText>
        </Section>
      ) : null}
      {content.improvementArea ? (
        <Section title={t("weeklyReport.section.INSIGHTS")}>
          <AivoText style={[styles.body, { color: colors.ink }]}>
            {copyText(locale, content.improvementArea.title)}
          </AivoText>

          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {copyText(locale, content.improvementArea.message)}
          </AivoText>

          <AivoText style={[styles.body, { color: colors.ink }]}>
            {copyText(locale, content.improvementArea.suggestion)}
          </AivoText>
        </Section>
      ) : null}

      <Section title={t("weeklyReport.section.INSIGHTS")}>
        {content.insights.length === 0 ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("weeklyReport.emptyDetail")}
          </AivoText>
        ) : (
          content.insights.map((insight, index) => (
            <View
              key={`${insight.kind}-${index}`}
              style={[styles.insight, { borderColor: colors.line }]}
              testID="weekly-report-insight"
            >
              <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
                {t(weeklyInsightKindKey(insight.kind))}
              </AivoText>

              <AivoText style={[styles.body, { color: colors.ink }]}>
                {copyText(locale, insight.title)}
              </AivoText>

              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {copyText(locale, insight.message)}
              </AivoText>
            </View>
          ))
        )}
      </Section>

      {content.nextWeekFocus.length > 0 ? (
        <Section title={t("weeklyReport.section.NEXT_WEEK")}>
          {content.nextWeekFocus.map((focus) => (
            <AivoText
              key={focus.kind}
              style={[styles.body, { color: colors.ink }]}
              testID="weekly-report-focus"
            >
              {t(weeklyFocusKindKey(focus.kind), { target: focus.target })}
            </AivoText>
          ))}
        </Section>
      ) : null}
    </ScrollView>
  );
}

/**
 * One section of the report.
 */
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      style={[
        styles.section,
        { backgroundColor: colors.surface, borderColor: colors.line },
      ]}
    >
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>{title}</AivoText>

      {children}
    </View>
  );
}

/**
 * One metric of a section of the report.
 */
function MetricRow({
  label,
  value,
  sublabel,
}: {
  label: string;
  value: string;
  sublabel?: string | null;
}) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={[styles.metric, { borderTopColor: colors.line }]}>
      <View style={styles.metricLabel}>
        <AivoText style={[styles.muted, { color: colors.muted }]}>{label}</AivoText>

        {sublabel ? (
          <AivoText style={[styles.sublabel, { color: colors.muted }]}>
            {sublabel}
          </AivoText>
        ) : null}
      </View>

      <AivoText style={[styles.metricValue, { color: colors.ink }]}>{value}</AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    gap: 16,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    gap: 16,
  },
  section: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  insight: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
  },
  headline: {
    fontSize: 28,
    // 1.3 times the size, so the stacked marks of Vietnamese are not clipped.
    lineHeight: 37,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  score: {
    fontSize: 44,
    fontWeight: "800",
    letterSpacing: -1.5,
  },
  scoreMax: {
    fontSize: 18,
    fontWeight: "600",
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
  },
  sublabel: {
    fontSize: 12,
  },
  metric: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  metricLabel: {
    flex: 1,
    gap: 2,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: "700",
  },
  retry: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
