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
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { formatNumber } from "@aivo/i18n";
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

import { SkipConfirmSheet, SkipReasonPicker } from "../components/skip-confirm-sheet";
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
import {
  exerciseNameKey,
  itemActions,
  itemCaloriesBurned,
  itemExplanation,
  itemMealSuggestion,
  itemSession,
  itemState,
  itemStatusKey,
  itemTitleKey,
} from "../view-model";

/**
 * The schedule of the day.
 *
 * The screen shows the plan the API built: the activities of the day, the
 * reason why each of them sits where it sits and the actions the user owns.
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
  const {
    day,
    isLoading,
    hasError,
    pendingId,
    suggestion,
    undoable,
    reload,
    complete,
    skip,
    undoSkip,
    dismissUndo,
    swapExercise,
    swapMeal,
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

      {day.conflicts.length > 0 ? (
        <View
          style={[styles.conflict, { borderColor: colors.danger }]}
          testID="schedule-conflicts"
        >
          <AivoText style={[styles.conflictTitle, { color: colors.danger }]}>
            {t("schedule.conflict.title")}
          </AivoText>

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
        <View testID="schedule-today-list">
          {day.items.map((item) => (
            <ScheduleRow
              busy={pendingId === item.id}
              item={item}
              key={item.id}
              onComplete={() => void complete(item)}
              onSkip={(reason) => setPendingSkip({ item, reason })}
              onSwap={(exerciseId) => swapExercise(item, exerciseId)}
              onSwapMeal={() => swapMeal(item)}
            />
          ))}
        </View>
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
 * One activity of the day.
 *
 * The row is a timeline: the moment is the anchor on the left, the activity
 * fills the rest. A completed activity recedes instead of disappearing, so
 * the user sees the shape of the day they lived.
 *
 * The row carries three things and no more: the title, the status and the
 * actions. The reason why the activity sits where it sits is behind a "Why?"
 * button, so the day reads at a glance.
 */
function ScheduleRow({
  item,
  busy,
  onComplete,
  onSkip,
  onSwap,
  onSwapMeal,
}: {
  item: ScheduleItem;
  busy: boolean;
  onComplete: () => void;
  onSkip: (reason: ScheduleSkipReason) => void;
  onSwap: (exerciseId: ExerciseId) => Promise<boolean>;
  onSwapMeal: () => Promise<boolean>;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { locale, t } = useLocale();
  const [skipping, setSkipping] = useState(false);
  const [swapFailed, setSwapFailed] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [justDone, setJustDone] = useState(false);

  const state = itemState(item);
  const titleKey = itemTitleKey(item);
  const explanation = itemExplanation(item);
  const actions = itemActions(item);
  const session = itemSession(item);
  const calories = itemCaloriesBurned(item);
  const meal = itemMealSuggestion(item);
  const canSwap = item.status === "PLANNED";

  /**
   * The micro-feedback of a completed activity.
   *
   * The tick settles in place for a moment, so the user sees that the tap
   * landed without a banner and without losing the place in the day.
   */
  const settle = useSharedValue(1);

  useEffect(() => {
    if (!justDone) {
      return;
    }

    settle.value = withSequence(
      withTiming(1.18, {
        duration: 140,
        easing: Easing.out(Easing.quad),
        reduceMotion: ReduceMotion.System,
      }),
      withTiming(1, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [justDone, settle]);

  const markerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: settle.get() }],
  }));

  /**
   * Complete the activity and acknowledge the tap.
   */
  const complete = () => {
    setJustDone(true);
    onComplete();

    setTimeout(() => setJustDone(false), 600);
  };

  return (
    <View
      style={[styles.row, { borderTopColor: colors.line }]}
      testID={`schedule-item-${item.id}`}
    >
      <View style={styles.moment}>
        <AivoText style={[styles.momentTime, { color: colors.ink }]}>
          {item.startTime}
        </AivoText>
        <AivoText style={[styles.momentDuration, { color: colors.muted }]}>
          {item.durationMinutes}′
        </AivoText>
      </View>

      <View style={styles.rowBody}>
        {/*
          The title of the activity and its status.

          The status is a chip, so the row carries one line and the day reads
          as a list of moments instead of a wall of text.
        */}
        <View style={styles.rowHeader}>
          {/*
            The marker of the activity.

            It settles for a moment when the user completes the activity, so
            the tap is acknowledged without a banner.
          */}
          <Animated.View style={markerStyle}>
            <AivoText
              style={[
                styles.marker,
                {
                  color:
                    state === "done"
                      ? colors.brand
                      : state === "missed"
                        ? colors.danger
                        : colors.muted,
                },
              ]}
            >
              {state === "done" ? "✓" : state === "missed" ? "–" : "○"}
            </AivoText>
          </Animated.View>

          <AivoText
            style={[
              styles.itemTitle,
              {
                color:
                  state === "planned" || state === "active"
                    ? colors.ink
                    : colors.muted,
                textDecorationLine: state === "done" ? "line-through" : "none",
              },
            ]}
          >
            {titleKey ? t(titleKey) : item.title}
          </AivoText>

          <View style={[styles.chip, { backgroundColor: colors.mist }]}>
            <AivoText style={[styles.chipText, { color: colors.muted }]}>
              {t(itemStatusKey(item.status))}
            </AivoText>
          </View>
        </View>

        {/*
          The reason why the activity sits where it sits.

          The reason is behind a button, so the day reads at a glance and the
          user can still ask why.
        */}
        {explanation ? (
          <View testID={`schedule-why-${item.id}`}>
            <Pressable
              accessibilityLabel={t("schedule.action.whyLabel")}
              accessibilityRole="button"
              onPress={() => setWhyOpen((open) => !open)}
              style={({ pressed }) => [
                styles.whyAction,
                pressed && styles.pressed,
              ]}
              testID={`schedule-why-toggle-${item.id}`}
            >
              <AivoText style={[styles.whyActionText, { color: colors.brand }]}>
                {t("schedule.action.why")}
              </AivoText>
            </Pressable>

            {whyOpen ? (
              <AivoText style={[styles.mutedText, { color: colors.muted }]}>
                {explanation.kind === "wording"
                  ? explanation.text
                  : t(explanation.key)}
              </AivoText>
            ) : null}
          </View>
        ) : null}

        {item.description ? (
          <AivoText style={[styles.mutedText, { color: colors.muted }]}>
            {item.description}
          </AivoText>
        ) : null}

        {session ? (
          <View
            style={[styles.session, { backgroundColor: colors.mist }]}
            testID={`schedule-session-${item.id}`}
          >
            <AivoText style={[styles.sessionTitle, { color: colors.brand }]}>
              {t("schedule.session.title")}
            </AivoText>

            {session.warmUpMinutes !== null ? (
              <View style={styles.sessionRow}>
                <AivoText style={[styles.mutedText, { color: colors.muted }]}>
                  {t("schedule.session.warmUp")}
                </AivoText>
                <AivoText style={[styles.mutedText, { color: colors.muted }]}>
                  {t("schedule.session.minutes", {
                    minutes: session.warmUpMinutes,
                  })}
                </AivoText>
              </View>
            ) : null}

            {session.exercises.map((block) => {
              const name = t(exerciseNameKey(block.exerciseId));

              return (
                <View
                  key={block.exerciseId}
                  style={[styles.sessionRow, { borderTopColor: colors.line }]}
                >
                  <View style={styles.sessionText}>
                    <AivoText style={[styles.exerciseName, { color: colors.ink }]}>
                      {name}
                    </AivoText>
                    <AivoText style={[styles.caption, { color: colors.muted }]}>
                      {block.reps !== null
                        ? t("schedule.session.reps", {
                            sets: block.sets,
                            reps: block.reps,
                          })
                        : t("schedule.session.hold", {
                            sets: block.sets,
                            seconds: block.holdSeconds ?? 0,
                          })}
                      {" · "}
                      {t("schedule.session.minutes", { minutes: block.minutes })}
                    </AivoText>
                  </View>

                  {canSwap ? (
                    <Pressable
                      accessibilityLabel={t("schedule.action.swapExerciseLabel", {
                        name,
                      })}
                      accessibilityRole="button"
                      disabled={busy}
                      onPress={() => {
                        setSwapFailed(false);
                        void onSwap(block.exerciseId).then((swapped) =>
                          setSwapFailed(!swapped),
                        );
                      }}
                      style={({ pressed }) => [
                        styles.swapAction,
                        { borderColor: colors.line },
                        pressed && styles.pressed,
                      ]}
                      testID={`schedule-swap-${item.id}-${block.exerciseId}`}
                    >
                      <AivoText
                        style={[styles.secondaryActionText, { color: colors.ink }]}
                      >
                        {t("schedule.action.swapExercise")}
                      </AivoText>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}

            {swapFailed ? (
              <AivoText
                accessibilityLiveRegion="polite"
                style={[styles.caption, { color: colors.danger }]}
              >
                {t("schedule.swap.failed")}
              </AivoText>
            ) : null}
          </View>
        ) : null}

        {calories !== null && calories > 0 ? (
          <AivoText style={[styles.caption, { color: colors.muted }]}>
            {t("schedule.session.calories", {
              kcal: formatNumber(locale, calories),
            })}
          </AivoText>
        ) : null}

        {meal ? (
          <View
            style={[styles.session, { backgroundColor: colors.mist }]}
            testID={`schedule-meal-${item.id}`}
          >
            <View style={styles.sessionRow}>
              <View style={styles.sessionText}>
                <AivoText style={[styles.exerciseName, { color: colors.ink }]}>
                  {t("schedule.meal.suggestion", { name: meal.name })}
                </AivoText>
                <AivoText style={[styles.caption, { color: colors.muted }]}>
                  {t("schedule.meal.nutrition", {
                    kcal: formatNumber(locale, meal.calories),
                    protein: formatNumber(locale, meal.protein),
                  })}
                </AivoText>
                {meal.isEstimate ? (
                  <AivoText style={[styles.caption, { color: colors.muted }]}>
                    {t("schedule.meal.estimate")}
                  </AivoText>
                ) : null}
              </View>

              {canSwap ? (
                <Pressable
                  accessibilityLabel={t("schedule.action.swapMealLabel", {
                    name: meal.name,
                  })}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => {
                    setSwapFailed(false);
                    void onSwapMeal().then((swapped) => setSwapFailed(!swapped));
                  }}
                  style={({ pressed }) => [
                    styles.swapAction,
                    { borderColor: colors.line },
                    pressed && styles.pressed,
                  ]}
                  testID={`schedule-swap-meal-${item.id}`}
                >
                  <AivoText
                    style={[styles.secondaryActionText, { color: colors.ink }]}
                  >
                    {t("schedule.action.swapMeal")}
                  </AivoText>
                </Pressable>
              ) : null}
            </View>

            {swapFailed ? (
              <AivoText
                accessibilityLiveRegion="polite"
                style={[styles.caption, { color: colors.danger }]}
              >
                {t("schedule.meal.swapFailed")}
              </AivoText>
            ) : null}
          </View>
        ) : null}

        {skipping ? (
          <SkipReasonPicker
            onPick={(reason) => {
              setSkipping(false);
              onSkip(reason);
            }}
          />
        ) : (
          <View style={styles.actionRow}>
            {actions.canComplete ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={complete}
                style={({ pressed }) => [
                  styles.primaryAction,
                  { backgroundColor: colors.brandSurface },
                  pressed && styles.pressed,
                ]}
                testID={`schedule-complete-${item.id}`}
              >
                <AivoText
                  style={[
                    styles.primaryActionText,
                    { color: colors.onBrandSurface },
                  ]}
                >
                  {t("schedule.action.complete")}
                </AivoText>
              </Pressable>
            ) : null}

            {actions.canSkip ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => setSkipping(true)}
                style={[styles.secondaryAction, { borderColor: colors.line }]}
                testID={`schedule-skip-${item.id}`}
              >
                <AivoText
                  style={[styles.secondaryActionText, { color: colors.ink }]}
                >
                  {t("schedule.action.skip")}
                </AivoText>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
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
        row: {
          flexDirection: "row",
          gap: ScheduleSpacing.md,
          borderTopWidth: 1,
          paddingTop: ScheduleSpacing.lg,
          marginTop: ScheduleSpacing.lg,
        },
        moment: {
          width: 56,
          gap: 2,
        },
        momentTime: {
          ...Typography.subheading,
          fontWeight: "700",
        },
        momentDuration: {
          ...Typography.caption,
        },
        rowBody: {
          flex: 1,
          gap: 4,
        },
        rowHeader: {
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: ScheduleSpacing.sm,
        },
        marker: {
          fontSize: 15,
        },
        itemTitle: {
          ...Typography.body,
          flexShrink: 1,
          fontWeight: "600",
        },
        chip: {
          borderRadius: ScheduleRadius.pill,
          paddingHorizontal: ScheduleSpacing.sm,
          paddingVertical: 2,
        },
        chipText: {
          ...Typography.caption,
        },
        whyAction: {
          minHeight: 36,
          justifyContent: "center",
          alignSelf: "flex-start",
        },
        whyActionText: {
          ...Typography.caption,
          fontWeight: "700",
        },
        actionRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: ScheduleSpacing.sm,
          marginTop: ScheduleSpacing.xs,
        },
        primaryAction: {
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: ScheduleRadius.pill,
          paddingHorizontal: ScheduleSpacing.lg,
          alignItems: "center",
          justifyContent: "center",
        },
        primaryActionText: {
          ...Typography.small,
          fontWeight: "700",
        },
        secondaryAction: {
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: ScheduleRadius.pill,
          borderWidth: 1,
          paddingHorizontal: ScheduleSpacing.lg,
          alignItems: "center",
          justifyContent: "center",
        },
        secondaryActionText: {
          ...Typography.small,
          fontWeight: "600",
        },
        calorieSummary: {
          ...Typography.small,
          fontWeight: "700",
        },
        caption: {
          ...Typography.caption,
        },
        session: {
          borderRadius: ScheduleRadius.lg,
          paddingHorizontal: ScheduleSpacing.md,
          paddingVertical: ScheduleSpacing.sm,
          marginTop: ScheduleSpacing.xs,
          gap: 2,
        },
        sessionTitle: {
          ...Typography.caption,
          fontWeight: "700",
        },
        sessionRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: ScheduleSpacing.sm,
          paddingVertical: ScheduleSpacing.xs,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: "transparent",
        },
        sessionText: {
          flex: 1,
          gap: 2,
        },
        exerciseName: {
          ...Typography.small,
          fontWeight: "600",
        },
        swapAction: {
          minHeight: MIN_TOUCH_TARGET,
          minWidth: MIN_TOUCH_TARGET,
          borderRadius: ScheduleRadius.pill,
          borderWidth: 1,
          paddingHorizontal: ScheduleSpacing.md,
          alignItems: "center",
          justifyContent: "center",
        },
        pressed: {          opacity: 0.7,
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
