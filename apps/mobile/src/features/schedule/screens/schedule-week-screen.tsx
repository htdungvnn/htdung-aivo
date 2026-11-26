import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleDayKey, scheduleDayShortKey } from "@aivo/i18n";
import { scheduleDayProgress } from "@aivo/analytics";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ScreenHeader } from "@/components/screen-header";
import { useLocale } from "@/features/settings/locale-provider";

import { useScheduleWeek } from "../hooks/use-schedule";
import {
  MIN_TOUCH_TARGET,
  useScheduleColors,
} from "../theme";
import {
  ScheduleRadius,
  ScheduleSpacing,
} from "../scale";
import { ScheduleTimeline } from "../components/schedule-timeline";

/**
 * The schedule of the week.
 *
 * The screen shows the seven days of the week the API built, one card per
 * day. The week is the shape of the plan, so the screen stays dense: the
 * totals, the progress and the moments of every day.
 *
 * Every number comes from the server. The screen never counts a day itself.
 */
export function ScheduleWeekScreen() {
  const insets = useSafeAreaInsets();
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();
  const { week, isLoading, hasError, reload } = useScheduleWeek();

  if (isLoading && !week) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <AivoText style={[styles.mutedText, { color: colors.muted }]}>
          {t("schedule.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !week) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("schedule.loadFailed")}
        </AivoText>

        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={[styles.retry, { borderColor: colors.line }]}
          testID="schedule-week-retry"
        >
          <AivoText style={[styles.retryText, { color: colors.ink }]}>
            {t("common.tryAgain")}
          </AivoText>
        </Pressable>
      </View>
    );
  }

  if (!week) {
    return null;
  }

  // The engine counts the week; the screen only shows the totals.
  const {
    workoutItems: workouts,
    recoveryItems: recovery,
    totalItems,
  } = week.summary;

  // The share of the week is a formula of the engine too.
  const progress = scheduleDayProgress(week.summary);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + ScheduleSpacing.xl,
          paddingBottom: insets.bottom + ScheduleSpacing.xxl,
        },
      ]}
      style={styles.screen}
      testID="schedule-week"
    >
      <ScreenHeader
        description={t("schedule.week.range", { from: week.from, to: week.to })}
        eyebrow={t("navigation.plan")}
        title={t("schedule.week.title")}
      />

      {/*
        The three cards of the overview.

        The design draws the totals of the week as cards, so the screen reads
        the plan at a glance before the days.
      */}
      <View style={styles.overview} testID="schedule-week-overview">
        <OverviewCard
          label={t("schedule.week.summary.workouts")}
          value={String(workouts)}
        />
        <OverviewCard
          label={t("schedule.week.summary.recovery")}
          value={String(recovery)}
        />
        <OverviewCard
          label={t("schedule.week.summary.totalItems")}
          value={String(totalItems)}
        />
      </View>

      {/*
        The progress of the week.

        The share comes from the engine, so the bar and the sentence can
        never disagree with each other.
      */}
      <View style={styles.progressBlock} testID="schedule-week-progress">
        <View style={styles.progressHeader}>
          <AivoText style={[styles.progressLabel, { color: colors.muted }]}>
            {t("stitch.schedule.week.progress", {
              completed: progress.completed,
              total: progress.total,
            })}
          </AivoText>

          <AivoText style={[styles.progressPercent, { color: colors.brand }]}>
            {t("stitch.schedule.progressPercent", { percent: progress.percent })}
          </AivoText>
        </View>

        <View
          accessibilityLabel={t("stitch.schedule.week.progress", {
            completed: progress.completed,
            total: progress.total,
          })}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: progress.percent }}
          style={[styles.progressTrack, { backgroundColor: colors.mist }]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.brandSurface,
                width: `${progress.percent}%`,
              },
            ]}
          />
        </View>
      </View>

      {/*
        The banner of the conflicts.

        The week carries the conflicts of every day of it, so the banner
        points at the time windows that need an adjustment.
      */}
      {week.conflicts.length > 0 ? (
        <View
          style={[styles.conflict, { borderColor: colors.danger }]}
          testID="schedule-week-conflicts"
        >
          <AivoText style={[styles.conflictTitle, { color: colors.danger }]}>
            {t("schedule.conflict.count", { count: week.conflicts.length })}
          </AivoText>

          <AivoText style={[styles.mutedText, { color: colors.muted }]}>
            {t("stitch.schedule.week.conflictHint")}
          </AivoText>
        </View>
      ) : null}

      <View testID="schedule-week-days">
        {week.days.map((day) => {
          const dayProgress = scheduleDayProgress(day.summary);

          return (
            <View
              key={day.date}
              style={[styles.card, { backgroundColor: colors.surface }]}
              testID={`schedule-day-${day.date}`}
            >
              <View style={styles.dayHeader}>
                <AivoText style={[styles.dayName, { color: colors.ink }]}>
                  {t(scheduleDayKey(day.weekday))}
                </AivoText>

                <AivoText style={[styles.dayDate, { color: colors.muted }]}>
                  {t(scheduleDayShortKey(day.weekday))} · {day.date}
                </AivoText>
              </View>

              {day.items.length === 0 ? (
                <AivoText style={[styles.mutedText, { color: colors.muted }]}>
                  {t("schedule.today.empty")}
                </AivoText>
              ) : (
                <>
                  {/*
                    The share of the day.

                    The bar of the day is short: the week stays dense.
                  */}
                  <View style={styles.dayProgressBlock}>
                    <View
                      accessibilityLabel={t("stitch.schedule.week.progress", {
                        completed: dayProgress.completed,
                        total: dayProgress.total,
                      })}
                      accessibilityRole="progressbar"
                      accessibilityValue={{
                        min: 0,
                        max: 100,
                        now: dayProgress.percent,
                      }}
                      style={[
                        styles.dayProgressTrack,
                        { backgroundColor: colors.mist },
                      ]}
                    >
                      <View
                        style={[
                          styles.dayProgressFill,
                          {
                            backgroundColor: colors.brandSurface,
                            width: `${dayProgress.percent}%`,
                          },
                        ]}
                      />
                    </View>

                    <AivoText
                      style={[styles.dayProgressPercent, { color: colors.brand }]}
                    >
                      {t("stitch.schedule.progressPercent", {
                        percent: dayProgress.percent,
                      })}
                    </AivoText>
                  </View>

                  {/*
                    The moments of the day.

                    The day draws the same timeline the Schedule screen
                    draws, so both screens read the same way.
                  */}
                  <ScheduleTimeline
                    conflicts={week.conflicts.filter((conflict) =>
                      day.items.some((item) => item.id === conflict.firstItemId),
                    )}
                    items={day.items}
                    testID={`schedule-day-timeline-${day.date}`}
                  />
                </>
              )}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

/**
 * One card of the overview of the week.
 */
function OverviewCard({ label, value }: { label: string; value: string }) {
  const colors = useScheduleColors();
  const styles = useStyles();

  return (
    <View style={[styles.overviewCard, { backgroundColor: colors.mist }]}>
      <AivoText style={[styles.overviewValue, { color: colors.ink }]}>
        {value}
      </AivoText>
      <AivoText style={[styles.overviewLabel, { color: colors.muted }]}>
        {label}
      </AivoText>
    </View>
  );
}

/**
 * The styles of the schedule of the week.
 */
function useStyles() {
  const colors = useScheduleColors();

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
          paddingHorizontal: ScheduleSpacing.xl,
        },
        content: {
          paddingHorizontal: ScheduleSpacing.lg,
          gap: ScheduleSpacing.md,
        },
        title: {
          ...Typography.title,
        },
        mutedText: {
          ...Typography.small,
        },
        overview: {
          flexDirection: "row",
          gap: ScheduleSpacing.sm,
        },
        overviewCard: {
          flex: 1,
          borderRadius: ScheduleRadius.xl,
          paddingVertical: ScheduleSpacing.md,
          paddingHorizontal: ScheduleSpacing.sm,
          alignItems: "center",
          gap: 2,
        },
        overviewValue: {
          ...Typography.heading,
        },
        overviewLabel: {
          ...Typography.caption,
          textAlign: "center",
        },
        progressBlock: {
          gap: ScheduleSpacing.xs,
        },
        progressHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: ScheduleSpacing.sm,
        },
        progressLabel: {
          ...Typography.caption,
        },
        progressPercent: {
          ...Typography.caption,
          fontWeight: "700",
        },
        progressTrack: {
          height: 6,
          borderRadius: ScheduleRadius.pill,
          overflow: "hidden",
        },
        progressFill: {
          height: "100%",
          borderRadius: ScheduleRadius.pill,
        },
        conflict: {
          borderWidth: 1,
          borderRadius: ScheduleRadius.xl,
          padding: ScheduleSpacing.lg,
          gap: ScheduleSpacing.xs,
        },
        conflictTitle: {
          ...Typography.small,
          fontWeight: "700",
        },
        card: {
          borderRadius: ScheduleRadius.xl,
          padding: ScheduleSpacing.lg,
          gap: ScheduleSpacing.md,
        },
        dayHeader: {
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: ScheduleSpacing.sm,
        },
        dayName: {
          ...Typography.subheading,
          fontWeight: "700",
        },
        dayDate: {
          ...Typography.caption,
        },
        dayProgressBlock: {
          flexDirection: "row",
          alignItems: "center",
          gap: ScheduleSpacing.sm,
        },
        dayProgressTrack: {
          flex: 1,
          height: 4,
          borderRadius: ScheduleRadius.pill,
          overflow: "hidden",
        },
        dayProgressFill: {
          height: "100%",
          borderRadius: ScheduleRadius.pill,
        },
        dayProgressPercent: {
          ...Typography.caption,
          fontWeight: "700",
          minWidth: 36,
          textAlign: "right",
        },
        retry: {
          borderWidth: 1,
          borderRadius: ScheduleRadius.pill,
          paddingVertical: ScheduleSpacing.sm,
          paddingHorizontal: ScheduleSpacing.lg,
          minHeight: MIN_TOUCH_TARGET,
          alignSelf: "flex-start",
          justifyContent: "center",
        },
        retryText: {
          ...Typography.label,
        },
      }),
    [colors],
  );
}
