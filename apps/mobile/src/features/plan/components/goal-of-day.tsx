import { StyleSheet, View } from "react-native";
import { formatNumber, missionLevelTitleKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Typography } from "@/constants/typography";
import { useMissions } from "@/features/missions/hooks/use-missions";
import { useLocale } from "@/features/settings/locale-provider";

import { PlanRadius, PlanSpacing } from "../scale";
import { usePlanColors } from "../theme";

/**
 * The goal of the day.
 *
 * The block answers one question: what has the user to reach today. It is
 * the first block of the Plan destination, because the plan of the day only
 * makes sense against a goal.
 *
 * The card carries the level of the user next to the title, so the user sees
 * where the goal stands before the number.
 *
 * The block never awards the XP and never decides whether the goal is
 * reached: the server owns both.
 */
export function GoalOfDay() {
  const { locale, t } = useLocale();
  const colors = usePlanColors();
  const { missions, isLoading, hasError, reload } = useMissions();

  if (isLoading && !missions) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="plan-goal"
      >
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.goal.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !missions) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="plan-goal"
      >
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="plan-goal-error"
          title={t("plan.goal.failed")}
        />
      </View>
    );
  }

  if (!missions) {
    return null;
  }

  const { progress, streak } = missions;
  const remaining = Math.max(
    0,
    progress.totalMissionCount - progress.completedMissionCount,
  );
  const ratio =
    progress.requiredXp > 0
      ? Math.min(1, progress.earnedXp / progress.requiredXp)
      : 0;

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID="plan-goal"
    >
      <View style={styles.header}>
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("plan.goal.title")}
        </AivoText>

        {/*
          The level of the user is a fact of the server, so the card shows it
          as it is and never computes a level of its own.
        */}
        <View
          style={[styles.level, { borderColor: colors.line }]}
          testID="plan-goal-level"
        >
          <AivoText style={[styles.levelText, { color: colors.brand }]}>
            {t(missionLevelTitleKey(streak.level.title))}
          </AivoText>
        </View>
      </View>

      <View style={styles.valueRow}>
        <AivoText style={[styles.value, { color: colors.ink }]}>
          {formatNumber(locale, progress.earnedXp)}
        </AivoText>

        <AivoText style={[styles.valueUnit, { color: colors.muted }]}>
          {t("plan.goal.xpTarget", {
            required: formatNumber(locale, progress.requiredXp),
          })}
        </AivoText>
      </View>

      {/*
        The progress is a track, so the user sees how far the day stands
        without reading a percentage.
      */}
      <View
        accessibilityLabel={t("plan.goal.title")}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(ratio * 100),
        }}
        style={[styles.track, { backgroundColor: colors.surfaceLow }]}
        testID="plan-goal-progress"
      >
        <View
          style={[
            styles.fill,
            { backgroundColor: colors.brandSurface, width: `${ratio * 100}%` },
          ]}
        />
      </View>

      {/*
        A day without a mission says so, and a day with every mission done
        celebrates it. Both used to read "Còn 0 nhiệm vụ để hoàn thành mục
        tiêu hôm nay".
      */}
      <AivoText style={[styles.muted, { color: colors.muted }]}>
        {progress.totalMissionCount === 0
          ? t("missions.empty")
          : progress.goalCompleted || remaining === 0
            ? t("missions.goal.complete")
            : progress.remainingXp !== undefined
              ? // The goal is a number of XP, not every mission: the server
                // says how many XP are still missing.
                t("missions.goal.xpLeft", { xp: progress.remainingXp })
              : remaining === 1
                ? t("missions.goal.oneMissionLeft")
                : t("missions.goal.missionsLeft", { count: remaining })}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: PlanRadius.card,
    padding: PlanSpacing.lg,
    gap: PlanSpacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: PlanSpacing.sm,
  },
  eyebrow: {
    ...Typography.eyebrow,
    flexShrink: 1,
  },
  level: {
    paddingHorizontal: PlanSpacing.sm,
    paddingVertical: 2,
    borderRadius: PlanRadius.pill,
    borderWidth: 1,
  },
  levelText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: PlanSpacing.sm,
  },
  value: {
    ...Typography.metric,
  },
  valueUnit: {
    ...Typography.subheading,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 4,
  },
  muted: {
    ...Typography.small,
  },
});
