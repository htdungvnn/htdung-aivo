import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ScheduleItem } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Typography } from "@/constants/typography";
import { useScheduleToday } from "@/features/schedule/hooks/use-schedule";
import {
  itemExplanation,
  itemState,
  itemTitleKey,
  itemStatusKey,
} from "@/features/schedule/view-model";
import { useLocale } from "@/features/settings/locale-provider";

import { PlanRadius, PlanSpacing } from "../scale";
import { usePlanColors } from "../theme";

/**
 * The plan of the day.
 *
 * The block shows what the day holds: the exercise and the meal the engine
 * planned, with the reason why each of them sits where it sits.
 *
 * The plan is built by the server from the profile of the user, so the block
 * never places an activity and never rewrites the plan of the day.
 */
export function PlanOfDay() {
  const router = useRouter();
  const { t } = useLocale();
  const colors = usePlanColors();
  const { day, isLoading, hasError, reload } = useScheduleToday();

  if (isLoading && !day) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="plan-of-day"
      >
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.today.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !day) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="plan-of-day"
      >
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="plan-of-day-error"
          title={t("plan.today.failed")}
        />
      </View>
    );
  }

  if (!day) {
    return null;
  }

  const items = day.items.filter((item) => item.status !== "CANCELLED");

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID="plan-of-day"
    >
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("plan.today.title")}
      </AivoText>

      <AivoText style={[styles.subtitle, { color: colors.muted }]}>
        {t("plan.today.subtitle")}
      </AivoText>

      {items.length === 0 ? (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.today.empty")}
        </AivoText>
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <PlanOfDayRow item={item} key={item.id} />
          ))}
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/plan/today")}
        style={({ pressed }) => [
          styles.open,
          { borderColor: colors.brand },
          pressed ? styles.pressed : null,
        ]}
        testID="plan-of-day-open"
      >
        <AivoText style={[styles.openText, { color: colors.brand }]}>
          {t("plan.today.open")}
        </AivoText>
        <Ionicons color={colors.brand} name="chevron-forward" size={16} />
      </Pressable>
    </View>
  );
}

/**
 * One activity of the day.
 *
 * The row carries the title, the status and the moment, and nothing else.
 * The reason why the activity sits where it sits is behind a "Why?" button,
 * so the day reads at a glance and the user can still ask why.
 */
function PlanOfDayRow({ item }: { item: ScheduleItem }) {
  const { t } = useLocale();
  const colors = usePlanColors();
  const [whyOpen, setWhyOpen] = useState(false);

  const titleKey = itemTitleKey(item);
  const explanation = itemExplanation(item);
  const state = itemState(item);

  return (
    <View
      style={[styles.row, { borderTopColor: colors.line }]}
      testID={`plan-of-day-item-${item.id}`}
    >
      <View
        style={[
          styles.icon,
          {
            backgroundColor: colors.surfaceLow,
            borderColor: colors.line,
            opacity: state === "done" ? 0.5 : 1,
          },
        ]}
      >
        <Ionicons color={colors.brand} name={iconFor(item.type)} size={18} />
      </View>

      <View style={styles.rowBody}>
        {/*
          The title of the activity and its status.

          The status is a chip, so the row carries one line and the day reads
          as a list of moments instead of a wall of text.
        */}
        <View style={styles.rowTitleLine}>
          <AivoText style={[styles.rowTitle, { color: colors.ink }]}>
            {titleKey ? t(titleKey) : item.title}
          </AivoText>

          <View style={[styles.chip, { backgroundColor: colors.surfaceLow }]}>
            <AivoText style={[styles.chipText, { color: colors.muted }]}>
              {t(itemStatusKey(item.status))}
            </AivoText>
          </View>
        </View>

        <AivoText style={[styles.rowMeta, { color: colors.muted }]}>
          {item.startTime} · {item.durationMinutes}{" "}
          {t("dashboard.card.minutes")}
        </AivoText>

        {/*
          The reason why the activity sits where it sits.

          The reason is behind a button, so the day reads at a glance and the
          user can still ask why.
        */}
        {explanation ? (
          <View>
            <Pressable
              accessibilityLabel={t("schedule.action.whyLabel")}
              accessibilityRole="button"
              onPress={() => setWhyOpen((open) => !open)}
              style={({ pressed }) => [
                styles.whyAction,
                pressed ? styles.pressed : null,
              ]}
              testID={`plan-of-day-why-${item.id}`}
            >
              <AivoText style={[styles.whyText, { color: colors.brand }]}>
                {t("schedule.action.why")}
              </AivoText>
            </Pressable>

            {whyOpen ? (
              <AivoText style={[styles.rowReason, { color: colors.muted }]}>
                {explanation.kind === "wording"
                  ? explanation.text
                  : t(explanation.key)}
              </AivoText>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/**
 * The icon of a kind of activity.
 */
function iconFor(type: string): keyof typeof Ionicons.glyphMap {
  switch (type) {
    case "WORKOUT":
      return "barbell";
    case "MEAL":
      return "restaurant";
    case "HYDRATION":
      return "water";
    case "SLEEP":
      return "moon";
    case "RECOVERY":
      return "heart";
    case "WALK":
      return "walk";
    case "COACH":
      return "chatbubble-ellipses";
    case "MISSION":
      return "checkmark-circle";
    case "HABIT":
      return "repeat";
    default:
      return "ellipse";
  }
}

const styles = StyleSheet.create({
  card: {
    borderRadius: PlanRadius.card,
    padding: PlanSpacing.lg,
    gap: PlanSpacing.md,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  subtitle: {
    ...Typography.small,
  },
  list: {
    gap: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: PlanSpacing.md,
    paddingTop: PlanSpacing.md,
    borderTopWidth: 1,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: PlanRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: PlanSpacing.sm,
  },
  chip: {
    borderRadius: PlanRadius.pill,
    paddingHorizontal: PlanSpacing.sm,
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
  whyText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  rowTitle: {
    ...Typography.body,
    fontWeight: "600",
  },
  rowMeta: {
    ...Typography.caption,
  },
  rowReason: {
    ...Typography.caption,
    opacity: 0.8,
  },
  open: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: PlanSpacing.xs,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: PlanRadius.pill,
  },
  openText: {
    ...Typography.body,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.6,
  },
  muted: {
    ...Typography.small,
  },
});
