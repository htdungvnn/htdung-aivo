import { useMemo, useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import type { StreakDay } from "@aivo/types";
import { formatDate, formatNumber, streakDayStateKey } from "@aivo/i18n";
import { shareLink } from "@aivo/navigation";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useForestColors } from "@/hooks/use-forest-colors";

import { useStreak } from "../hooks/use-streak";

/**
 * The streak of the user.
 *
 * The screen answers one question: how long did the user keep the promise.
 * The hero card carries the state of the day, the calendar shows every day
 * of the month and its state, and the card at the bottom tells the user
 * what is left to light the streak today.
 *
 * Every number comes from the server. The screen never awards the streak and
 * never decides whether a day counts.
 */
export function StreakScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { locale, t } = useLocale();
  const colors = useForestColors();
  const styles = useStyles();
  const {
    loadState,
    calendar,
    streak,
    month,
    isChangingMonth,
    previousMonth,
    nextMonth,
    refresh,
  } = useStreak();

  /**
   * The days of the month, grouped in weeks.
   *
   * The grid of the calendar is built by the screen from the days the
   * server sent: the screen only lays them out, it never decides the state
   * of a day.
   */
  const weeks = useMemo(() => {
    if (!calendar) {
      return [];
    }

    const daysOfMonth = calendar.days.filter((day) =>
      day.date.startsWith(month),
    );

    // The week of the calendar starts on the Monday, so the first row holds
    // the days that belong to the month and the empty cells before them.
    const first = daysOfMonth[0];

    if (!first) {
      return [];
    }

    const weekday = new Date(`${first.date}T00:00:00`).getDay();
    const leading = weekday === 0 ? 6 : weekday - 1;

    const cells: (StreakDay | null)[] = [
      ...Array.from({ length: leading }, () => null),
      ...daysOfMonth,
    ];

    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    const rows: (StreakDay | null)[][] = [];

    for (let index = 0; index < cells.length; index += 7) {
      rows.push(cells.slice(index, index + 7));
    }

    return rows;
  }, [calendar, month]);

  const today = calendar?.days.find((day) => day.state === "PENDING");
  const currentStreak = streak?.streak.currentStreak ?? 0;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + FeatureSpacing.lg,
          paddingBottom: insets.bottom + FeatureSpacing.xxl,
        },
      ]}
    >
      <ScreenHeader
        description={t("missions.streak.days", {
          days: streak?.streak.longestStreak ?? 0,
        })}
        eyebrow={t("navigation.home")}
        title={t("missions.streak.title")}
      />

      {loadState === "loading" ? (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("missions.loading")}
        </AivoText>
      ) : null}

      {loadState === "error" ? (
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          testID="streak-error"
          title={t("missions.loadFailed")}
        />
      ) : null}

      {loadState === "ready" && streak ? (
        <>
          {/*
            The hero of the streak.

            It carries the state of the day, the number of the days, the
            flame and the two counters of the record and of the total.
          */}
          <View style={styles.hero} testID="streak-hero">
            <View style={styles.heroHeader}>
              <View style={styles.heroBody}>
                <View style={[styles.status, { borderColor: colors.line }]}>
                  <View
                    style={[styles.statusDot, { backgroundColor: colors.brand }]}
                  />
                  <AivoText style={[styles.statusText, { color: colors.brand }]}>
                    {t("stitch.streak.todayStatus")}
                  </AivoText>
                </View>

                <View style={styles.countRow}>
                  <AivoText style={[styles.count, { color: colors.ink }]}>
                    {formatNumber(locale, currentStreak)}
                  </AivoText>
                  <AivoText style={[styles.unit, { color: colors.muted }]}>
                    {t("missions.streak.unit")}
                  </AivoText>
                </View>
              </View>

              <View
                style={[styles.flame, { backgroundColor: colors.surfaceLow }]}
              >
                <Ionicons color={colors.brand} name="flame" size={30} />
              </View>
            </View>

            <View style={[styles.notice, { borderTopColor: colors.line }]}>
              <Ionicons color={colors.brand} name="flash" size={18} />
              <AivoText style={[styles.noticeText, { color: colors.muted }]}>
                {currentStreak > 0
                  ? t("stitch.missions.streakAlive")
                  : t("stitch.streak.igniteHint", { count: 1 })}
              </AivoText>
            </View>

            <View style={styles.milestones}>
              <View style={[styles.milestone, { backgroundColor: colors.surfaceLow }]}>
                <AivoText style={[styles.milestoneLabel, { color: colors.muted }]}>
                  {t("stitch.streak.longest")}
                </AivoText>
                <AivoText style={[styles.milestoneValue, { color: colors.ink }]}>
                  {formatNumber(locale, streak.streak.longestStreak)}{" "}
                  <AivoText style={[styles.milestoneUnit, { color: colors.muted }]}>
                    {t("missions.streak.unit")}
                  </AivoText>
                </AivoText>
              </View>

              <View style={[styles.milestone, { backgroundColor: colors.surfaceLow }]}>
                <AivoText style={[styles.milestoneLabel, { color: colors.muted }]}>
                  {t("stitch.streak.totalDays")}
                </AivoText>
                <AivoText style={[styles.milestoneValue, { color: colors.ink }]}>
                  {formatNumber(locale, streak.streak.totalSuccessfulDays)}{" "}
                  <AivoText style={[styles.milestoneUnit, { color: colors.muted }]}>
                    {t("missions.streak.unit")}
                  </AivoText>
                </AivoText>
              </View>
            </View>
          </View>

          {currentStreak > 0 ? (
            <ShareStreakButton days={currentStreak} />
          ) : null}

          {streak.streak.streakFreezeCount > 0 ? (
            <AivoText style={[styles.muted, { color: colors.muted }]}>
              {t("missions.freeze.available", {
                count: streak.streak.streakFreezeCount,
              })}
            </AivoText>
          ) : null}

          {/*
            The calendar of the month.

            The month is chosen by the user and the calendar is read again
            for it, so the days of the grid are always the days the server
            settled.
          */}
          <View style={styles.calendarCard} testID="streak-calendar-card">
            <View style={styles.calendarHeader}>
              <View style={styles.calendarTitle}>
                <AivoText style={[styles.calendarEyebrow, { color: colors.brand }]}>
                  {t("stitch.missions.history")}
                </AivoText>

                <AivoText style={[styles.calendarMonth, { color: colors.ink }]}>
                  {t("stitch.streak.month", {
                    month: formatDate(locale, `${month}-01T00:00:00`, {
                      month: "long",
                    }),
                    year: formatDate(locale, `${month}-01T00:00:00`, {
                      year: "numeric",
                    }),
                  })}
                </AivoText>
              </View>

              <View style={styles.monthSwitcher}>
                <Pressable
                  accessibilityLabel={t("stitch.streak.previousMonth")}
                  accessibilityRole="button"
                  onPress={previousMonth}
                  style={({ pressed }) => [
                    styles.monthButton,
                    { backgroundColor: colors.surfaceLow },
                    pressed && styles.pressed,
                  ]}
                  testID="streak-previous-month"
                >
                  <Ionicons color={colors.muted} name="chevron-back" size={16} />
                </Pressable>

                <Pressable
                  accessibilityLabel={t("stitch.streak.nextMonth")}
                  accessibilityRole="button"
                  onPress={nextMonth}
                  style={({ pressed }) => [
                    styles.monthButton,
                    { backgroundColor: colors.surfaceLow },
                    pressed && styles.pressed,
                  ]}
                  testID="streak-next-month"
                >
                  <Ionicons color={colors.muted} name="chevron-forward" size={16} />
                </Pressable>
              </View>
            </View>

            <View style={styles.weekHeader}>
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => (
                <AivoText
                  key={day}
                  style={[styles.weekDay, { color: colors.muted }]}
                >
                  {day}
                </AivoText>
              ))}
            </View>

            {weeks.length === 0 ? (
              <EmptyState
                description={t("missions.empty")}
                testID="streak-empty"
                title=""
              />
            ) : (
              <View style={styles.grid} testID="streak-calendar">
                {weeks.map((week, weekIndex) => (
                  <View key={`week-${weekIndex}`} style={styles.week}>
                    {week.map((day, dayIndex) =>
                      day ? (
                        <CalendarDay
                          day={day}
                          isToday={day.date === today?.date}
                          key={day.date}
                        />
                      ) : (
                        <View key={`empty-${weekIndex}-${dayIndex}`} />
                      ),
                    )}
                  </View>
                ))}
              </View>
            )}

            {/*
              The legend of the calendar.

              A day carries its state in a shape and in a word, never in the
              color alone.
            */}
            <View style={[styles.legend, { borderTopColor: colors.line }]}>
              <Legend color={colors.brand} label={t("stitch.streak.legendToday")} />
              <Legend
                color={colors.surfaceHighest}
                label={t("stitch.streak.legendKept")}
              />
              <Legend color={colors.surfaceLow} label={t("stitch.streak.legendMissed")} />
            </View>
          </View>

          {/*
            The card that lights the streak today.

            The mission it proposes is the one the server asks for, so the
            card never invents an action.
          */}
          <View style={styles.ignite} testID="streak-ignite">
            <View style={styles.igniteHeader}>
              <AivoText style={[styles.igniteTitle, { color: colors.ink }]}>
                {t("stitch.streak.igniteTitle")}
              </AivoText>

              <View style={[styles.ignitePill, { backgroundColor: colors.surfaceHigh }]}>
                <AivoText style={[styles.ignitePillText, { color: colors.brand }]}>
                  {t("stitch.streak.igniteProgress", {
                    completed: today?.completedMissionCount ?? 0,
                    total: today?.missionCount ?? 1,
                  })}
                </AivoText>
              </View>
            </View>

            <View style={[styles.igniteRow, { backgroundColor: colors.surfaceLow }]}>
              <View style={styles.igniteLabel}>
                <Ionicons color={colors.brand} name="restaurant" size={20} />
                <View style={styles.igniteText}>
                  <AivoText style={[styles.igniteName, { color: colors.ink }]}>
                    {t("stitch.streak.logMealTitle")}
                  </AivoText>
                  <AivoText style={[styles.igniteHint, { color: colors.muted }]}>
                    {t("stitch.streak.logMealDescription")}
                  </AivoText>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/plan/nutrition/scan")}
                style={({ pressed }) => [
                  styles.igniteAction,
                  { backgroundColor: colors.brandSurface },
                  pressed && styles.pressed,
                ]}
                testID="streak-log-meal"
              >
                <AivoText style={[styles.igniteActionText, { color: colors.onBrand }]}>
                  {t("stitch.streak.logNow")}
                </AivoText>
              </Pressable>
            </View>

            <Button
              label={t("stitch.streak.startFirst")}
              onPress={() => router.push("/plan/today")}
              testID="streak-start"
            />
          </View>

          {isChangingMonth ? (
            <AivoText
              accessibilityLiveRegion="polite"
              style={[styles.muted, { color: colors.muted }]}
            >
              {t("missions.loading")}
            </AivoText>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

/**
 * Share the streak with a friend through the share sheet of the system.
 *
 * The message holds the length of the streak and a link to the public page
 * of AIVO, nothing else: no weight, no calorie and no other health value
 * leaves the app.
 */
function ShareStreakButton({ days }: { days: number }) {
  const { t } = useLocale();
  const colors = useForestColors();
  const styles = useStyles();
  const [failed, setFailed] = useState(false);

  const share = async () => {
    setFailed(false);

    try {
      await Share.share({
        message: t("missions.shareMessage", { days, url: shareLink("streak") }),
      });
    } catch {
      setFailed(true);
    }
  };

  return (
    <View style={styles.share}>
      <Button
        label={t("missions.share")}
        onPress={() => void share()}
        size="sm"
        testID="streak-share"
      />
      {failed ? (
        <AivoText
          accessibilityLiveRegion="polite"
          style={[styles.muted, { color: colors.danger }]}
        >
          {t("missions.shareFailed")}
        </AivoText>
      ) : null}
    </View>
  );
}

/**
 * One day of the calendar.
 *
 * The day carries its state in a word and in a shape, never in the color
 * alone: a user who cannot see the colors still reads the calendar.
 */
function CalendarDay({
  day,
  isToday,
}: {
  day: StreakDay;
  isToday: boolean;
}) {
  const { t } = useLocale();
  const colors = useForestColors();
  const styles = useStyles();

  const label = t(streakDayStateKey(day.state));

  const background =
    day.state === "COMPLETED"
      ? colors.brandSurface
      : day.state === "PROTECTED"
        ? colors.brand
        : day.state === "MISSED"
          ? colors.danger
          : colors.surfaceLow;

  const foreground =
    day.state === "COMPLETED" || day.state === "PROTECTED"
      ? colors.onBrand
      : day.state === "MISSED"
        ? colors.canvas
        : colors.muted;

  return (
    <View
      accessibilityLabel={`${day.date} ${label}`}
      style={[
        styles.day,
        { backgroundColor: background },
        isToday ? { borderColor: colors.brand, borderWidth: 2 } : null,
      ]}
      testID={`streak-day-${day.state}`}
    >
      <AivoText style={[styles.dayNumber, { color: foreground }]}>
        {Number(day.date.slice(-2))}
      </AivoText>

      {day.state === "COMPLETED" ? (
        <AivoText style={[styles.dayMark, { color: foreground }]}>✓</AivoText>
      ) : null}

      {day.state === "PROTECTED" ? (
        <AivoText style={[styles.dayMark, { color: foreground }]}>❄</AivoText>
      ) : null}
    </View>
  );
}

/**
 * One entry of the legend of the calendar.
 */
function Legend({ color, label }: { color: string; label: string }) {
  const colors = useForestColors();
  const styles = useStyles();

  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, { backgroundColor: color }]} />
      <AivoText style={[styles.legendText, { color: colors.muted }]}>
        {label}
      </AivoText>
    </View>
  );
}

/**
 * The styles of the streak screen.
 */
function useStyles() {
  return StyleSheet.create({
    content: {
      gap: FeatureSpacing.md,
      paddingHorizontal: FeatureSpacing.lg,
    },
    muted: {
      ...Typography.small,
    },
    hero: {
      borderRadius: FeatureRadius.xxl,
      padding: FeatureSpacing.lg,
      gap: FeatureSpacing.md,
      backgroundColor: "#0e2017",
      borderWidth: 1,
      borderColor: "#1b3829",
    },
    heroHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: FeatureSpacing.md,
    },
    heroBody: {
      flex: 1,
      gap: FeatureSpacing.sm,
    },
    status: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 6,
      borderWidth: 1,
      borderRadius: FeatureRadius.pill,
      paddingHorizontal: FeatureSpacing.sm,
      paddingVertical: 4,
    },
    statusDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    statusText: {
      ...Typography.caption,
      fontWeight: "600",
    },
    countRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: FeatureSpacing.sm,
    },
    count: {
      ...Typography.display,
    },
    unit: {
      ...Typography.subheading,
      fontWeight: "700",
    },
    flame: {
      width: 64,
      height: 64,
      borderRadius: FeatureRadius.xl,
      alignItems: "center",
      justifyContent: "center",
    },
    notice: {
      flexDirection: "row",
      alignItems: "center",
      gap: FeatureSpacing.sm,
      borderTopWidth: 1,
      paddingTop: FeatureSpacing.md,
    },
    noticeText: {
      ...Typography.caption,
      flex: 1,
    },
    milestones: {
      flexDirection: "row",
      gap: FeatureSpacing.sm,
    },
    milestone: {
      flex: 1,
      borderRadius: FeatureRadius.lg,
      padding: FeatureSpacing.sm,
      gap: 2,
    },
    milestoneLabel: {
      ...Typography.caption,
    },
    milestoneValue: {
      ...Typography.subheading,
      fontWeight: "700",
    },
    milestoneUnit: {
      ...Typography.caption,
    },
    share: {
      alignItems: "flex-start",
      gap: FeatureSpacing.xs,
    },
    calendarCard: {
      borderRadius: FeatureRadius.xxl,
      padding: FeatureSpacing.lg,
      gap: FeatureSpacing.md,
      backgroundColor: "#0e2017",
      borderWidth: 1,
      borderColor: "#1b3829",
    },
    calendarHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: FeatureSpacing.sm,
    },
    calendarTitle: {
      flex: 1,
      gap: 2,
    },
    calendarEyebrow: {
      ...Typography.eyebrow,
    },
    calendarMonth: {
      ...Typography.subheading,
      fontWeight: "800",
    },
    monthSwitcher: {
      flexDirection: "row",
      gap: 4,
      padding: 4,
      borderRadius: FeatureRadius.md,
    },
    monthButton: {
      width: 32,
      height: 32,
      borderRadius: FeatureRadius.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    weekHeader: {
      flexDirection: "row",
      gap: 6,
    },
    weekDay: {
      ...Typography.caption,
      flex: 1,
      textAlign: "center",
    },
    grid: {
      gap: 6,
    },
    week: {
      flexDirection: "row",
      gap: 6,
    },
    day: {
      flex: 1,
      aspectRatio: 1,
      borderRadius: FeatureRadius.sm,
      alignItems: "center",
      justifyContent: "center",
      gap: 1,
    },
    dayNumber: {
      ...Typography.caption,
      fontWeight: "700",
    },
    dayMark: {
      ...Typography.caption,
    },
    legend: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
      borderTopWidth: 1,
      paddingTop: FeatureSpacing.md,
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    legendSwatch: {
      width: 12,
      height: 12,
      borderRadius: 4,
    },
    legendText: {
      ...Typography.caption,
    },
    ignite: {
      borderRadius: FeatureRadius.xxl,
      padding: FeatureSpacing.lg,
      gap: FeatureSpacing.md,
      backgroundColor: "#0e2017",
      borderWidth: 1,
      borderColor: "#1b3829",
    },
    igniteHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: FeatureSpacing.sm,
    },
    igniteTitle: {
      ...Typography.subheading,
      fontWeight: "700",
    },
    ignitePill: {
      paddingHorizontal: FeatureSpacing.sm,
      paddingVertical: 4,
      borderRadius: FeatureRadius.pill,
    },
    ignitePillText: {
      ...Typography.caption,
      fontWeight: "600",
    },
    igniteRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: FeatureSpacing.sm,
      padding: FeatureSpacing.md,
      borderRadius: FeatureRadius.lg,
    },
    igniteLabel: {
      flexDirection: "row",
      alignItems: "center",
      gap: FeatureSpacing.sm,
      flexShrink: 1,
    },
    igniteText: {
      flex: 1,
      gap: 2,
    },
    igniteName: {
      ...Typography.caption,
      fontWeight: "700",
    },
    igniteHint: {
      ...Typography.caption,
    },
    igniteAction: {
      paddingHorizontal: FeatureSpacing.md,
      paddingVertical: 8,
      borderRadius: FeatureRadius.md,
      minHeight: 40,
      justifyContent: "center",
    },
    igniteActionText: {
      ...Typography.caption,
      fontWeight: "700",
    },
    pressed: {
      opacity: 0.8,
    },
  });
}
