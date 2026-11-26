import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatNumber } from "@aivo/i18n";
import { scheduleDayProgress } from "@aivo/analytics";
import type { ExerciseId, ScheduleItem } from "@aivo/types";
import {
  scheduleItemIdOfQuery,
  SCHEDULE_UNDO_WINDOW_MS,
  skipReplacesWorkout,
  type ScheduleSkipReason,
} from "@aivo/schedule-content";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { SkipConfirmSheet } from "../components/skip-confirm-sheet";
import { ScheduleTimeline } from "../components/schedule-timeline";
import { UndoNotice } from "../components/undo-notice";
import { useScheduleToday } from "../hooks/use-schedule";
import {
  MIN_TOUCH_TARGET,
  useScheduleColors,
} from "../theme";
import {
  ScheduleRadius,
  ScheduleSpacing,
} from "../scale";

/**
 * The schedule of the day.
 *
 * The screen shows the plan the API built: the activities of the day, the
 * reason why each of them sits where it sits and the actions the user owns.
 *
 * The day is a timeline, the way the design of the Stitch project draws it:
 * a progress bar, the energy of the day, the banner of the conflicts and the
 * moments of the day below.
 *
 * Every number comes from the server. The screen never places an activity,
 * never decides whether an activity is missed and never rewrites the plan.
 */

/**
 * A skip that is waiting for its confirmation.
 */
type PendingSkip = {
  item: ScheduleItem;
  reason: ScheduleSkipReason;
};

export function ScheduleTodayScreen() {
  const insets = useSafeAreaInsets();
  const colors = useScheduleColors();
  const styles = useStyles();
  const { locale, t } = useLocale();
  const [pendingSkip, setPendingSkip] = useState<PendingSkip | null>(null);
  const [resolution, setResolution] = useState<{
    movedItems: number;
    remainingConflicts: number;
  } | null>(null);
  const {
    day,
    isLoading,
    hasError,
    pendingId,
    suggestion,
    undoable,
    isResolving,
    reload,
    complete,
    skip,
    undoSkip,
    dismissUndo,
    swapExercise,
    swapMeal,
    resolveConflicts,
  } = useScheduleToday({ explain: true });

  /**
   * The activity a deep link points at.
   *
   * A notification says "your workout starts in 20 minutes". The link it
   * carries opens the day on the activity itself, so the user lands on the
   * row they were told about.
   */
  const { item: deepLinkedItemId } = useLocalSearchParams<{
    item?: string;
  }>();
  const deepLinkedId = scheduleItemIdOfQuery(deepLinkedItemId ?? null);
  const scrollRef = useRef<ScrollViewInstance | null>(null);

  useEffect(() => {
    if (!deepLinkedId || !day) {
      return;
    }

    const index = day.items.findIndex((item) => item.id === deepLinkedId);

    if (index < 0) {
      return;
    }

    // The row is roughly 130 points tall, so the scroll lands the activity
    // in the middle of the screen instead of under the header.
    scrollRef.current?.scrollTo({
      y: Math.max(0, index * 130 - 120),
      animated: true,
    });
  }, [day, deepLinkedId]);

  if (isLoading && !day) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <AivoText style={[styles.mutedText, { color: colors.muted }]}>
          {t("schedule.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !day) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="schedule-today-error"
          title={t("schedule.loadFailed")}
        />
      </View>
    );
  }

  if (!day) {
    return null;
  }

  // What is left is counted by the engine: a skipped or a missed activity is
  // never "left to do".
  const remaining = day.summary.remainingItems;

  // The share of the day is a formula of the engine, not of the screen.
  const progress = scheduleDayProgress(day.summary);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + ScheduleSpacing.xl,
            paddingBottom: insets.bottom + ScheduleSpacing.xxl,
          },
        ]}
        ref={scrollRef}
        style={styles.screen}
        testID="schedule-today"
      >
        <ScreenHeader
          description={t("schedule.today.summary", {
            completed: day.summary.completedItems,
            total: day.summary.totalItems,
          })}
          eyebrow={t("navigation.plan")}
          title={t("schedule.today.title")}
        />

        {/*
          The progress of the day.

          The share comes from the engine, so the bar and the sentence can
          never disagree with each other.
        */}
        <View style={styles.progressBlock} testID="schedule-today-progress">
          <View style={styles.progressHeader}>
            <AivoText style={[styles.progressLabel, { color: colors.muted }]}>
              {t("stitch.schedule.progress", {
                completed: progress.completed,
                total: progress.total,
              })}
            </AivoText>

            <AivoText style={[styles.progressPercent, { color: colors.brand }]}>
              {t("stitch.schedule.progressPercent", { percent: progress.percent })}
            </AivoText>
          </View>

          <View
            accessibilityLabel={t("stitch.schedule.progress", {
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

        {day.summary.missedItems > 0 ? (
          <AivoText style={[styles.mutedText, { color: colors.muted }]}>
            {t("schedule.today.missed", { count: day.summary.missedItems })}
          </AivoText>
        ) : null}

        {day.energy?.targetCalories != null && day.energy.remainingCalories != null ? (
          <AivoText
            style={[styles.calorieSummary, { color: colors.ink }]}
            testID="schedule-energy"
          >
            {t("schedule.energy.summary", {
              consumed: formatNumber(locale, day.energy.consumedCalories),
              target: formatNumber(locale, day.energy.targetCalories),
              remaining: formatNumber(locale, day.energy.remainingCalories),
            })}
          </AivoText>
        ) : null}

        {day.summary.caloriesBurned !== null && day.summary.caloriesBurned > 0 ? (
          <AivoText
            style={[styles.calorieSummary, { color: colors.ink }]}
            testID="schedule-calories"
          >
            {t("schedule.today.caloriesBurned", {
              kcal: formatNumber(locale, day.summary.caloriesBurned),
            })}
          </AivoText>
        ) : null}

        {/*
          The banner of the conflicts.

          The button lets the engine move the activities that can move. It is
          never a model: the resolution is a deterministic function of the
          day and of the availability of the user.
        */}
        {day.conflicts.length > 0 ? (
          <View
            style={[styles.conflict, { borderColor: colors.danger }]}
            testID="schedule-conflicts"
          >
            <View style={styles.conflictHeader}>
              <AivoText style={[styles.conflictTitle, { color: colors.danger }]}>
                {t("schedule.conflict.title")}
              </AivoText>

              <Pressable
                accessibilityLabel={t("stitch.schedule.conflict.autoFixLabel")}
                accessibilityRole="button"
                disabled={isResolving}
                onPress={() => {
                  void resolveConflicts().then((result) => {
                    if (result) {
                      setResolution(result);
                    }
                  });
                }}
                style={({ pressed }) => [
                  styles.autoFix,
                  { borderColor: colors.brand },
                  pressed && styles.pressed,
                ]}
                testID="schedule-resolve-conflicts"
              >
                <AivoText style={[styles.autoFixText, { color: colors.brand }]}>
                  {isResolving
                    ? t("stitch.schedule.conflict.busy")
                    : t("stitch.schedule.conflict.autoFix")}
                </AivoText>
              </Pressable>
            </View>

            {day.conflicts.map((conflict) => (
              <AivoText
                key={`${conflict.firstItemId}-${conflict.secondItemId}`}
                style={[styles.mutedText, { color: colors.ink }]}
              >
                {t("schedule.conflict.description", {
                  start: conflict.startTime,
                  end: conflict.endTime,
                })}
              </AivoText>
            ))}
          </View>
        ) : null}

        {/*
          The answer of the resolution.

          The screen says what the engine did, so the user is never told
          everything is fine when it is not.
        */}
        {resolution ? (
          <AivoText
            accessibilityLiveRegion="polite"
            style={[styles.resolution, { color: colors.brand }]}
            testID="schedule-resolution"
          >
            {resolution.remainingConflicts > 0
              ? t("stitch.schedule.conflict.remaining", {
                  count: resolution.remainingConflicts,
                })
              : resolution.movedItems > 0
                ? t("stitch.schedule.conflict.resolved", {
                    count: resolution.movedItems,
                  })
                : t("stitch.schedule.conflict.resolvedNone")}
          </AivoText>
        ) : null}

        {day.items.length === 0 ? (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <AivoText style={[styles.title, { color: colors.ink }]}>
              {t("schedule.empty.title")}
            </AivoText>

            <AivoText style={[styles.mutedText, { color: colors.muted }]}>
              {t("schedule.empty.hint")}
            </AivoText>
          </View>
        ) : (
          <ScheduleTimeline
            busyId={pendingId}
            conflicts={day.conflicts}
            items={day.items}
            onComplete={(item) => void complete(item)}
            onSkip={(item, reason) => setPendingSkip({ item, reason })}
            onSwapExercise={(item: ScheduleItem, exerciseId: string) =>
              void swapExercise(item, exerciseId as ExerciseId)
            }
            onSwapMeal={(item) => void swapMeal(item)}
            testID="schedule-today-list"
          />
        )}

        {suggestion ? (
          <View
            style={[styles.card, { backgroundColor: colors.mist }]}
            testID="schedule-suggestion"
          >
            <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
              {t("schedule.suggestion.title").toUpperCase()}
            </AivoText>

            <AivoText style={[styles.body, { color: colors.ink }]}>
              {t("schedule.suggestion.description", {
                start: suggestion.startTime,
                end: suggestion.endTime,
              })}
            </AivoText>
          </View>
        ) : null}

        {remaining > 0 ? (
          <AivoText style={[styles.mutedText, { color: colors.muted }]}>
            {t("schedule.today.remaining", { count: remaining })}
          </AivoText>
        ) : null}
      </ScrollView>

      {/*
        The confirmation of a skip.

        The sheet appears only after the user gave a reason, and it says what
        the day will look like before the change happens.
      */}
      <SkipConfirmSheet
        onCancel={() => setPendingSkip(null)}
        onConfirm={() => {
          const pending = pendingSkip;

          setPendingSkip(null);

          if (pending) {
            void skip(pending.item, pending.reason);
          }
        }}
        reason={pendingSkip?.reason ?? "OTHER"}
        replacesWorkout={
          pendingSkip
            ? skipReplacesWorkout(pendingSkip.item, pendingSkip.reason)
            : false
        }
        visible={pendingSkip !== null}
      />

      {/*
        The undo of a skip.

        The notice stays for ten seconds. After that the change is final.
      */}
      {undoable ? (
        <UndoNotice
          actionLabel={t("schedule.skip.undo")}
          durationMs={SCHEDULE_UNDO_WINDOW_MS}
          message={t("schedule.skip.submitted")}
          onAction={() => void undoSkip()}
          onExpire={dismissUndo}
        />
      ) : null}
    </View>
  );
}

/**
 * The styles of the schedule screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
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
        eyebrow: {
          ...Typography.eyebrow,
        },
        body: {
          ...Typography.body,
        },
        mutedText: {
          ...Typography.small,
        },
        card: {
          borderRadius: ScheduleRadius.xl,
          padding: ScheduleSpacing.lg,
          gap: ScheduleSpacing.sm,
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
          ...Typography.small,
        },
        progressPercent: {
          ...Typography.small,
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
        conflictHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: ScheduleSpacing.sm,
        },
        conflictTitle: {
          ...Typography.small,
          fontWeight: "700",
        },
        autoFix: {
          minHeight: 36,
          borderRadius: ScheduleRadius.md,
          borderWidth: 1,
          paddingHorizontal: ScheduleSpacing.md,
          alignItems: "center",
          justifyContent: "center",
        },
        autoFixText: {
          ...Typography.caption,
          fontWeight: "700",
        },
        resolution: {
          ...Typography.caption,
          fontWeight: "700",
        },
        calorieSummary: {
          ...Typography.small,
          fontWeight: "700",
        },
        pressed: {
          opacity: 0.7,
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
          ...Typography.small,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
