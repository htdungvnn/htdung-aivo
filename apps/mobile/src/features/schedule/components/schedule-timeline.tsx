/**
 * The timeline of a day of the schedule.
 *
 * The day of the schedule reads as a timeline: a stem, a node per activity,
 * the moment on the left and the body of the activity on the right. The
 * component is shared by the day and the week, so both screens draw the same
 * moment the same way.
 *
 * The component never places an activity and never decides whether an
 * activity is missed: every number comes from the server.
 */

import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { ScheduleConflict, ScheduleItem } from "@aivo/types";
import { formatNumber, type TranslationKey } from "@aivo/i18n";

import type { ScheduleSkipReason } from "@aivo/schedule-content";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { SkipReasonPicker } from "./skip-confirm-sheet";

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
 * The timeline of the activities of a day.
 *
 * The stem is drawn behind the nodes, so the day reads as one line instead of
 * a list of rows. The stem stops at the last activity, so it never hangs in
 * the empty space below the day.
 */
export function ScheduleTimeline({
  items,
  conflicts,
  busyId,
  onComplete,
  onSkip,
  onSwapExercise,
  onSwapMeal,
  testID,
}: {
  /** The activities of the day, in the order of the server. */
  items: ScheduleItem[];
  /** The conflicts of the day, so the node of an activity can be marked. */
  conflicts?: ScheduleConflict[];
  /** The activity that is being changed, when one is. */
  busyId?: string | null;
  /** Mark an activity as completed. */
  onComplete?: (item: ScheduleItem) => void;
  /** Skip an activity, with the reason the user gave. */
  onSkip?: (item: ScheduleItem, reason: ScheduleSkipReason) => void;
  /** Swap one exercise of a workout. */
  onSwapExercise?: (item: ScheduleItem, exerciseId: string) => void;
  /** Swap the dish of a meal. */
  onSwapMeal?: (item: ScheduleItem) => void;
  testID?: string;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();

  /**
   * The activities that are in a conflict.
   *
   * The node of an activity that clashes is drawn in the danger color, so the
   * user sees the clash without reading the banner.
   */
  const conflicting = useMemo(() => {
    const ids = new Set<string>();

    for (const conflict of conflicts ?? []) {
      ids.add(conflict.firstItemId);
      ids.add(conflict.secondItemId);
    }

    return ids;
  }, [conflicts]);

  /**
   * The partner of every activity that clashes.
   *
   * The design shows the name of the other activity next to the clash, so
   * the user reads "clashes with: Team meeting" instead of two identifiers.
   * The name is the title the server sent, localized when the activity
   * carries a key of its own.
   */
  const partners = useMemo(() => {
    const byId = new Map(items.map((item) => [item.id, item]));
    const found = new Map<
      string,
      { title: string; startTime: string; endTime: string }
    >();

    for (const conflict of conflicts ?? []) {
      const first = byId.get(conflict.firstItemId);
      const second = byId.get(conflict.secondItemId);

      if (first && !found.has(first.id)) {
        found.set(first.id, {
          title: titleOf(second, t),
          startTime: conflict.startTime,
          endTime: conflict.endTime,
        });
      }

      if (second && !found.has(second.id)) {
        found.set(second.id, {
          title: titleOf(first, t),
          startTime: conflict.startTime,
          endTime: conflict.endTime,
        });
      }
    }

    return found;
  }, [conflicts, items, t]);

  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.timeline} testID={testID}>
      {/*
        The stem of the day.

        It sits behind the nodes and stops at the last activity, so it never
        hangs in the empty space below the day.
      */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.stem, { backgroundColor: colors.line }]}
      />

      {items.map((item) => (
        <TimelineRow
          busy={busyId === item.id}
          conflicting={conflicting.has(item.id)}
          item={item}
          key={item.id}
          onComplete={onComplete}
          onSkip={onSkip}
          onSwapExercise={onSwapExercise}
          onSwapMeal={onSwapMeal}
          partner={partners.get(item.id) ?? null}
        />
      ))}
    </View>
  );
}

/**
 * The title of an activity, as the screen shows it.
 *
 * A generated activity carries the key of its own title, so the client
 * localizes it. An activity the user typed carries no key and keeps the
 * title the user gave.
 */
function titleOf(
  item: ScheduleItem | undefined,
  t: (key: TranslationKey) => string,
): string {
  if (!item) {
    return "";
  }

  return item.titleKey ? t(item.titleKey as TranslationKey) : item.title;
}

/**
 * One activity of the timeline.
 *
 * The row carries the moment, the node, the title, the status and the
 * actions. The reason why the activity sits where it sits is behind a
 * "Why?" button, so the day reads at a glance.
 */
function TimelineRow({
  item,
  busy,
  conflicting,
  partner,
  onComplete,
  onSkip,
  onSwapExercise,
  onSwapMeal,
}: {
  item: ScheduleItem;
  busy: boolean;
  conflicting: boolean;
  /**
   * The activity this one clashes with, when it clashes with one.
   *
   * The row names the other activity, so the user reads a clash in words and
   * not in two identifiers.
   */
  partner: { title: string; startTime: string; endTime: string } | null;
  onComplete?: (item: ScheduleItem) => void;
  onSkip?: (item: ScheduleItem, reason: ScheduleSkipReason) => void;
  onSwapExercise?: (item: ScheduleItem, exerciseId: string) => void;
  onSwapMeal?: (item: ScheduleItem) => void;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { locale, t } = useLocale();
  const [whyOpen, setWhyOpen] = useState(false);
  const [skipping, setSkipping] = useState(false);

  const state = itemState(item);
  const titleKey = itemTitleKey(item);
  const explanation = itemExplanation(item);
  const actions = itemActions(item);
  const session = itemSession(item);
  const calories = itemCaloriesBurned(item);
  const meal = itemMealSuggestion(item);
  const canSwap = item.status === "PLANNED";

  return (
    <View style={styles.row} testID={`schedule-item-${item.id}`}>
      <View style={styles.moment}>
        <AivoText style={[styles.momentTime, { color: colors.ink }]}>
          {item.startTime}
        </AivoText>
        <AivoText style={[styles.momentDuration, { color: colors.muted }]}>
          {item.durationMinutes}′
        </AivoText>
      </View>

      {/*
        The node of the activity.

        The node is a ring on the stem of the day: it is filled when the
        activity is done, and it carries the danger color when the activity
        clashes with another one.
      */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.node,
          {
            borderColor: conflicting
              ? colors.danger
              : state === "done"
                ? colors.brand
                : colors.line,
            backgroundColor: colors.canvas,
          },
        ]}
      >
        <View
          style={[
            styles.nodeCore,
            {
              backgroundColor: conflicting
                ? colors.danger
                : state === "done"
                  ? colors.brand
                  : "transparent",
            },
          ]}
        />
      </View>

      <View style={styles.body}>
        <View style={styles.header}>
          <AivoText
            style={[
              styles.title,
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

          {conflicting ? (
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.danger, borderColor: colors.danger },
              ]}
              testID={`schedule-conflict-badge-${item.id}`}
            >
              <AivoText style={[styles.badgeText, { color: colors.canvas }]}>
                {t("stitch.schedule.item.conflictBadge")}
              </AivoText>
            </View>
          ) : (
            <View style={[styles.badge, { backgroundColor: colors.mist }]}>
              <AivoText style={[styles.badgeText, { color: colors.muted }]}>
                {t(itemStatusKey(item.status))}
              </AivoText>
            </View>
          )}
        </View>

        {/*
          The activity this one clashes with.

          The name of the partner makes the clash readable: the user sees
          "clashes with: Team meeting (18:00 - 18:15)" instead of two
          identifiers and a window.
        */}
        {partner ? (
          <AivoText
            style={[styles.partner, { color: colors.muted }]}
            testID={`schedule-conflict-partner-${item.id}`}
          >
            {t("stitch.schedule.conflict.partner", {
              title: partner.title,
              start: partner.startTime,
              end: partner.endTime,
            })}
          </AivoText>
        ) : null}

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
              <Ionicons color={colors.brand} name="chevron-forward" size={12} />
            </Pressable>

            {whyOpen ? (
              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {explanation.kind === "wording"
                  ? explanation.text
                  : t(explanation.key)}
              </AivoText>
            ) : null}
          </View>
        ) : null}

        {item.description ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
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

                  {canSwap && onSwapExercise ? (
                    <Pressable
                      accessibilityLabel={t("schedule.action.swapExerciseLabel", {
                        name,
                      })}
                      accessibilityRole="button"
                      disabled={busy}
                      onPress={() => onSwapExercise(item, block.exerciseId)}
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
          </View>
        ) : null}

        {calories !== null && calories > 0 ? (
          <AivoText style={[styles.caption, { color: colors.muted }]}>
            {t("schedule.session.calories", {
              kcal: formatNumber(locale, calories),
            })}
          </AivoText>
        ) : null}

        {/*
          The dish the engine suggested for the meal.

          The dish comes from the server with its calories and its protein, so
          the card never shows a number of its own.
        */}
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
              </View>

              {canSwap && onSwapMeal ? (
                <Pressable
                  accessibilityLabel={t("schedule.action.swapMealLabel", {
                    name: meal.name,
                  })}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => onSwapMeal(item)}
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
          </View>
        ) : null}

        {actions.canComplete || actions.canSkip ? (
          <View style={styles.actionRow}>
            {actions.canComplete && onComplete ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => onComplete(item)}
                style={({ pressed }) => [
                  styles.primaryAction,
                  { backgroundColor: colors.brandSurface },
                  pressed && styles.pressed,
                ]}
                testID={`schedule-complete-${item.id}`}
              >
                <Ionicons color={colors.onBrandSurface} name="checkmark" size={16} />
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

            {actions.canSkip && onSkip ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => setSkipping((open) => !open)}
                style={({ pressed }) => [
                  styles.secondaryAction,
                  { borderColor: colors.line },
                  pressed && styles.pressed,
                ]}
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
        ) : null}

        {/*
          The reasons of a skip.

          The reason is asked before the change happens: the sheet that
          follows tells the user what the day will look like.
        */}
        {skipping && onSkip ? (
          <SkipReasonPicker
            onPick={(reason: ScheduleSkipReason) => {
              setSkipping(false);
              onSkip(item, reason);
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

/**
 * The styles of the timeline.
 */
function useStyles() {
  return useMemo(
    () =>
      StyleSheet.create({
        timeline: {
          gap: ScheduleSpacing.xl,
        },
        stem: {
          position: "absolute",
          top: 12,
          bottom: 12,
          left: 66,
          width: 2,
          borderRadius: 1,
        },
        row: {
          flexDirection: "row",
          alignItems: "flex-start",
          gap: ScheduleSpacing.md,
        },
        moment: {
          width: 44,
          gap: 2,
        },
        momentTime: {
          ...Typography.body,
          fontWeight: "700",
        },
        momentDuration: {
          ...Typography.caption,
        },
        node: {
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          alignItems: "center",
          justifyContent: "center",
          marginTop: 2,
        },
        nodeCore: {
          width: 8,
          height: 8,
          borderRadius: 4,
        },
        body: {
          flex: 1,
          gap: 4,
        },
        header: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: ScheduleSpacing.sm,
        },
        title: {
          ...Typography.label,
          flexShrink: 1,
        },
        badge: {
          borderRadius: ScheduleRadius.pill,
          borderWidth: 1,
          borderColor: "transparent",
          paddingHorizontal: ScheduleSpacing.sm,
          paddingVertical: 2,
        },
        badgeText: {
          ...Typography.caption,
        },
        whyAction: {
          flexDirection: "row",
          alignItems: "center",
          gap: 2,
          minHeight: 32,
          alignSelf: "flex-start",
        },
        whyActionText: {
          ...Typography.caption,
          fontWeight: "700",
        },
        muted: {
          ...Typography.small,
        },
        partner: {
          ...Typography.caption,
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
        },
        sessionText: {
          flex: 1,
          gap: 2,
        },
        exerciseName: {
          ...Typography.small,
          fontWeight: "600",
        },
        actionRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: ScheduleSpacing.sm,
          marginTop: ScheduleSpacing.xs,
        },
        primaryAction: {
          flex: 1,
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: ScheduleRadius.md,
          paddingHorizontal: ScheduleSpacing.lg,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        },
        primaryActionText: {
          ...Typography.label,
          fontWeight: "700",
        },
        secondaryAction: {
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: ScheduleRadius.md,
          borderWidth: 1,
          paddingHorizontal: ScheduleSpacing.lg,
          alignItems: "center",
          justifyContent: "center",
        },
        secondaryActionText: {
          ...Typography.label,
        },
        swapAction: {
          minHeight: 40,
          borderRadius: ScheduleRadius.pill,
          borderWidth: 1,
          paddingHorizontal: ScheduleSpacing.md,
          alignItems: "center",
          justifyContent: "center",
        },
        pressed: {
          opacity: 0.7,
        },
      }),
    [],
  );
}
