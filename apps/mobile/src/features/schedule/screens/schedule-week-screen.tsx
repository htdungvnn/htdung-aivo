import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleDayKey, scheduleDayShortKey } from "@aivo/i18n";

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
import { itemState, itemTitleKey } from "../view-model";

/**
 * The schedule of the week.
 *
 * The screen shows the seven days of the week the API built, one block per
 * day. The week is the shape of the plan, so the screen stays dense: the
 * moments, the kinds of activity and the state of each of them.
 *
 * Every number comes from the server.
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
        <Text style={[styles.mutedText, { color: colors.muted }]}>
          {t("schedule.loading")}
        </Text>
      </View>
    );
  }

  if (hasError && !week) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <Text style={[styles.title, { color: colors.ink }]}>
          {t("schedule.loadFailed")}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={[styles.retry, { borderColor: colors.line }]}
          testID="schedule-week-retry"
        >
          <Text style={[styles.retryText, { color: colors.ink }]}>
            {t("common.tryAgain")}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!week) {
    return null;
  }

  const workouts = week.days.reduce(
    (sum, day) =>
      sum + day.items.filter((item) => item.type === "WORKOUT").length,
    0,
  );
  const recovery = week.days.reduce(
    (sum, day) =>
      sum + day.items.filter((item) => item.type === "RECOVERY").length,
    0,
  );
  const totalItems = week.days.reduce(
    (sum, day) => sum + day.items.length,
    0,
  );
  const completed = week.days.reduce(
    (sum, day) =>
      sum + day.items.filter((item) => item.status === "COMPLETED").length,
    0,
  );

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
      <Text style={[styles.title, { color: colors.ink }]}>
        {t("schedule.week.title")}
      </Text>

      <Text style={[styles.mutedText, { color: colors.muted }]}>
        {t("schedule.week.range", { from: week.from, to: week.to })}
      </Text>

      <View
        style={[styles.summary, { backgroundColor: colors.mist }]}
        testID="schedule-week-summary"
      >
        <Summary
          label={t("schedule.week.summary.workouts")}
          value={String(workouts)}
        />
        <Summary
          label={t("schedule.week.summary.recovery")}
          value={String(recovery)}
        />
        <Summary
          label={t("schedule.week.summary.totalItems")}
          value={String(totalItems)}
        />
        <Summary
          label={t("schedule.today.summary", {
            completed,
            total: totalItems,
          })}
          value={String(completed)}
        />
      </View>

      {week.conflicts.length > 0 ? (
        <View
          style={[styles.conflict, { borderColor: colors.danger }]}
          testID="schedule-week-conflicts"
        >
          <Text style={[styles.conflictTitle, { color: colors.danger }]}>
            {t("schedule.conflict.count", { count: week.conflicts.length })}
          </Text>
        </View>
      ) : null}

      <View testID="schedule-week-days">
        {week.days.map((day) => (
          <View
            key={day.date}
            style={[styles.card, { backgroundColor: colors.surface }]}
            testID={`schedule-day-${day.date}`}
          >
            <View style={styles.dayHeader}>
              <Text style={[styles.dayName, { color: colors.ink }]}>
                {t(scheduleDayKey(day.weekday))}
              </Text>

              <Text style={[styles.dayDate, { color: colors.muted }]}>
                {t(scheduleDayShortKey(day.weekday))} · {day.date}
              </Text>
            </View>

            {day.items.length === 0 ? (
              <Text style={[styles.mutedText, { color: colors.muted }]}>
                {t("schedule.today.empty")}
              </Text>
            ) : (
              <View style={styles.items}>
                {day.items.map((item) => {
                  const state = itemState(item);
                  const titleKey = itemTitleKey(item);

                  return (
                    <View key={item.id} style={styles.itemRow}>
                      <Text
                        style={[styles.itemTime, { color: colors.ink }]}
                      >
                        {item.startTime}
                      </Text>

                      <View style={styles.itemText}>
                        <Text
                          style={[
                            styles.itemTitle,
                            {
                              color:
                                state === "planned" || state === "active"
                                  ? colors.ink
                                  : colors.muted,
                              textDecorationLine:
                                state === "done" ? "line-through" : "none",
                            },
                          ]}
                        >
                          {titleKey ? t(titleKey) : item.title}
                        </Text>

                        <Text
                          style={[styles.itemDuration, { color: colors.muted }]}
                        >
                          {item.durationMinutes}′
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

/**
 * One value of the summary of the week.
 */
function Summary({ label, value }: { label: string; value: string }) {
  const colors = useScheduleColors();
  const styles = useStyles();

  return (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryLabel, { color: colors.muted }]}>
        {label}
      </Text>
      <Text style={[styles.summaryValue, { color: colors.ink }]}>{value}</Text>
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
          fontSize: 28,
          fontWeight: "800",
          letterSpacing: -0.8,
        },
        mutedText: {
          fontSize: 14,
          lineHeight: 20,
        },
        summary: {
          borderRadius: ScheduleRadius.xl,
          padding: ScheduleSpacing.lg,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: ScheduleSpacing.md,
        },
        summaryItem: {
          flexGrow: 1,
          minWidth: 70,
          gap: 2,
        },
        summaryLabel: {
          fontSize: 12,
        },
        summaryValue: {
          fontSize: 22,
          fontWeight: "800",
          letterSpacing: -0.5,
        },
        conflict: {
          borderWidth: 1,
          borderRadius: ScheduleRadius.xl,
          padding: ScheduleSpacing.lg,
        },
        conflictTitle: {
          fontSize: 14,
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
          fontSize: 18,
          fontWeight: "700",
        },
        dayDate: {
          fontSize: 12,
        },
        items: {
          gap: ScheduleSpacing.md,
        },
        itemRow: {
          flexDirection: "row",
          gap: ScheduleSpacing.md,
        },
        itemTime: {
          width: 52,
          fontSize: 14,
          fontWeight: "700",
        },
        itemText: {
          flex: 1,
          gap: 2,
        },
        itemTitle: {
          fontSize: 15,
          fontWeight: "500",
        },
        itemDuration: {
          fontSize: 12,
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
          fontSize: 14,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
