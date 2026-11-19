import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useMissions } from "@/features/missions/hooks/use-missions";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The goal of the day.
 *
 * The block answers one question: what has the user to reach today. It is
 * the first block of the Plan destination, because the plan of the day only
 * makes sense against a goal.
 *
 * The block never awards the XP and never decides whether the goal is
 * reached: the server owns both.
 */
export function GoalOfDay() {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { missions, isLoading, hasError, reload } = useMissions();

  if (isLoading && !missions) {
    return (
      <Panel testID="plan-goal">
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.goal.loading")}
        </AivoText>
      </Panel>
    );
  }

  if (hasError && !missions) {
    return (
      <Panel testID="plan-goal">
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="plan-goal-error"
          title={t("plan.goal.failed")}
        />
      </Panel>
    );
  }

  if (!missions) {
    return null;
  }

  const { progress } = missions;
  const remaining = Math.max(
    0,
    progress.totalMissionCount - progress.completedMissionCount,
  );
  const ratio =
    progress.requiredXp > 0
      ? Math.min(1, progress.earnedXp / progress.requiredXp)
      : 0;

  return (
    <Panel testID="plan-goal">
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("plan.goal.title")}
      </AivoText>

      <AivoText style={[styles.value, { color: colors.ink }]}>
        {t("missions.goal.progress", {
          earned: progress.earnedXp,
          required: progress.requiredXp,
        })}
      </AivoText>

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
        style={[styles.track, { backgroundColor: colors.mist }]}
        testID="plan-goal-progress"
      >
        <View
          style={[
            styles.fill,
            { backgroundColor: colors.brand, width: `${ratio * 100}%` },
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
    </Panel>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  value: {
    ...Typography.metric,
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
