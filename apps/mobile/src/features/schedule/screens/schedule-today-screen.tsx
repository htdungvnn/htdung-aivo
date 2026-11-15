import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleSkipReasonKey } from "@aivo/i18n";
import type { ScheduleItem } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";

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
  itemActions,
  itemExplanation,
  itemState,
  itemStatusKey,
  itemTitleKey,
  itemTypeKey,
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
 * The reason of a skip, offered to the user.
 */
const SKIP_REASONS = [
  "BUSY",
  "TIRED",
  "SORE",
  "UNMOTIVATED",
  "OTHER",
] as const;

export function ScheduleTodayScreen() {
  const insets = useSafeAreaInsets();
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();
  const {
    day,
    isLoading,
    hasError,
    pendingId,
    suggestion,
    reload,
    complete,
    skip,
  } = useScheduleToday();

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
        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("schedule.loadFailed")}
        </AivoText>

        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={[styles.retry, { borderColor: colors.line }]}
          testID="schedule-today-retry"
        >
          <AivoText style={[styles.retryText, { color: colors.ink }]}>
            {t("common.tryAgain")}
          </AivoText>
        </Pressable>
      </View>
    );
  }

  if (!day) {
    return null;
  }

  const remaining = Math.max(
    0,
    day.summary.totalItems - day.summary.completedItems,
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
      testID="schedule-today"
    >
      <AivoText style={[styles.title, { color: colors.ink }]}>
        {t("schedule.today.title")}
      </AivoText>

      <AivoText style={[styles.mutedText, { color: colors.muted }]}>
        {t("schedule.today.summary", {
          completed: day.summary.completedItems,
          total: day.summary.totalItems,
        })}
      </AivoText>

      {day.summary.missedItems > 0 ? (
        <AivoText style={[styles.mutedText, { color: colors.muted }]}>
          {t("schedule.today.missed", { count: day.summary.missedItems })}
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
              onSkip={(reason) => void skip(item, reason)}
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
  );
}

/**
 * One activity of the day.
 *
 * The row is a timeline: the moment is the anchor on the left, the activity
 * fills the rest. A completed activity recedes instead of disappearing, so
 * the user sees the shape of the day they lived.
 */
function ScheduleRow({
  item,
  busy,
  onComplete,
  onSkip,
}: {
  item: ScheduleItem;
  busy: boolean;
  onComplete: () => void;
  onSkip: (reason: (typeof SKIP_REASONS)[number] | undefined) => void;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();
  const [skipping, setSkipping] = useState(false);

  const state = itemState(item);
  const titleKey = itemTitleKey(item);
  const explanation = itemExplanation(item);
  const actions = itemActions(item);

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
        <View style={styles.rowHeader}>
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

          <AivoText style={[styles.kind, { color: colors.muted }]}>
            {t(itemTypeKey(item.type))}
          </AivoText>
        </View>

        <AivoText style={[styles.mutedText, { color: colors.muted }]}>
          {t(itemStatusKey(item.status))}
        </AivoText>

        {explanation ? (
          <AivoText style={[styles.mutedText, { color: colors.muted }]}>
            {explanation.kind === "wording"
              ? explanation.text
              : t(explanation.key)}
          </AivoText>
        ) : null}

        {skipping ? (
          <View style={styles.skipRow}>
            {SKIP_REASONS.map((reason) => (
              <Pressable
                accessibilityRole="button"
                key={reason}
                onPress={() => onSkip(reason)}
                style={[styles.skipChip, { borderColor: colors.line }]}
                testID={`schedule-skip-${reason}`}
              >
                <AivoText style={[styles.skipChipText, { color: colors.ink }]}>
                  {t(scheduleSkipReasonKey(reason))}
                </AivoText>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.actionRow}>
            {actions.canComplete ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={onComplete}
                style={({ pressed }) => [
                  styles.primaryAction,
                  { backgroundColor: colors.brandSurface },
                  pressed && styles.pressed,
                ]}
                testID={`schedule-complete-${item.id}`}
              >
                <AivoText style={[styles.primaryActionText, { color: "#FFFFFF" }]}>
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
          fontSize: 28,
          fontWeight: "800",
          letterSpacing: -0.8,
        },
        eyebrow: {
          fontSize: 12,
          fontWeight: "600",
          letterSpacing: 1,
        },
        body: {
          fontSize: 16,
          lineHeight: 22,
        },
        mutedText: {
          fontSize: 14,
          lineHeight: 20,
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
          fontSize: 14,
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
          fontSize: 18,
          fontWeight: "700",
          letterSpacing: -0.3,
        },
        momentDuration: {
          fontSize: 12,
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
          flexShrink: 1,
          fontSize: 16,
          fontWeight: "600",
        },
        kind: {
          fontSize: 12,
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
          fontSize: 14,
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
          fontSize: 14,
          fontWeight: "600",
        },
        skipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: ScheduleSpacing.sm,
          marginTop: ScheduleSpacing.xs,
        },
        skipChip: {
          borderWidth: 1,
          borderRadius: ScheduleRadius.pill,
          paddingVertical: ScheduleSpacing.sm,
          paddingHorizontal: ScheduleSpacing.md,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
        },
        skipChipText: {
          fontSize: 13,
          fontWeight: "600",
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
          fontSize: 14,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
