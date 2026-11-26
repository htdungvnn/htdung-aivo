import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
import { useLocale } from "@/features/settings/locale-provider";

import { ScheduleConflictBanner } from "../components/schedule-conflict-banner";
import { ScheduleProgressPanel } from "../components/schedule-progress-panel";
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
  const { t } = useLocale();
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
    paywallReason,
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

          The panel carries the share of the activities that are done and the
          energy of the day. Every number of it comes from the engine, so
          the bar, the sentence and the timeline can never disagree.
        */}
        <ScheduleProgressPanel
          energy={day.energy}
          summary={day.summary}
          testID="schedule-today-progress"
        />

        {day.summary.missedItems > 0 ? (
          <AivoText style={[styles.mutedText, { color: colors.muted }]}>
            {t("schedule.today.missed", { count: day.summary.missedItems })}
          </AivoText>
        ) : null}

        {/*
          The banner of the conflicts.

          The button lets the engine move the activities that can move. It is
          never a model: the resolution is a deterministic function of the
          day and of the availability of the user.
        */}
        {day.conflicts.length > 0 ? (
          <ScheduleConflictBanner
            conflicts={day.conflicts}
            isResolving={isResolving}
            onResolve={() => {
              void resolveConflicts().then((result) => {
                if (result) {
                  setResolution(result);
                }
              });
            }}
            testID="schedule-conflicts"
          />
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
        The paywall of the resolution of the conflicts.

        The resolution is metered: a plan that does not carry the adaptive
        schedule, or a period whose quota is used up, refuses the call. The
        refusal is a prompt of the upgrade and not a failure.
      */}
      <FeaturePaywall reason={paywallReason} testID="schedule-today-paywall" />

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
        resolution: {
          ...Typography.caption,
          fontWeight: "700",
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
