import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import { paletteFor } from "@aivo/theme";

import { useMissions } from "../hooks/use-missions";

/**
 * The daily missions widget.
 *
 * The widget is the smallest thing that tells the user where the day stands:
 * the streak, the progress towards the daily goal and the missions that are
 * left.
 *
 * The progress is a row of segments, one per mission, so a user sees how
 * many missions are left instead of reading a percentage.
 *
 * Every number comes from the server. The widget never awards XP and never
 * decides whether a mission is completed.
 */
export function MissionsWidget() {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { missions, isLoading, hasError, pendingId, reload, complete } =
    useMissions();

  if (isLoading && !missions) {
    return (
      <View style={styles.card} testID="missions-widget">
        <ActivityIndicator color={colors.accent} />
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("missions.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !missions) {
    return (
      <View style={styles.card} testID="missions-widget">
        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("missions.title")}
        </AivoText>

        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("missions.loadFailed")}
        </AivoText>

        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={[styles.retry, { borderColor: colors.line }]}
          testID="missions-retry"
        >
          <AivoText style={[styles.retryText, { color: colors.ink }]}>
            {t("common.tryAgain")}
          </AivoText>
        </Pressable>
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

  return (
    <View
      style={[styles.card, { borderColor: colors.line, backgroundColor: colors.surface }]}
      testID="missions-widget"
    >
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("missions.title").toUpperCase()}
      </AivoText>

      <AivoText
        style={[styles.streak, { color: colors.ink }]}
        testID="missions-streak"
      >
        {streak.streak.currentStreak > 0
          ? t("missions.streak", { days: streak.streak.currentStreak })
          : t("missions.streak.none")}
      </AivoText>

      {streak.streak.streakFreezeCount > 0 ? (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("missions.freeze.available", {
            count: streak.streak.streakFreezeCount,
          })}
        </AivoText>
      ) : null}

      <View style={[styles.goalBlock, { borderTopColor: colors.line }]}>
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("missions.goal.title")}
        </AivoText>

        <AivoText
          style={[styles.goal, { color: colors.ink }]}
          testID="missions-goal-progress"
        >
          {t("missions.goal.progress", {
            earned: progress.earnedXp,
            required: progress.requiredXp,
          })}
        </AivoText>

        {/*
          The progress is a segment per mission: the user sees how many
          missions are left instead of reading a percentage.
        */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.segments}
          testID="missions-segments"
        >
          {missions.missions.map((mission) => (
            <View
              key={mission.id}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    mission.status === "COMPLETED" ? colors.accent : colors.line,
                },
              ]}
            />
          ))}
        </View>

        {progress.goalCompleted ? (
          <AivoText
            style={[styles.accent, { color: colors.brand }]}
            testID="missions-goal-complete"
          >
            {t("missions.goal.complete")}
          </AivoText>
        ) : remaining > 0 ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("missions.goal.missionsLeft", { count: remaining })}
          </AivoText>
        ) : null}

        {progress.perfectDay ? (
          <AivoText
            style={[styles.accent, { color: colors.brand }]}
            testID="missions-perfect-day"
          >
            {t("missions.perfectDay")}
          </AivoText>
        ) : null}
      </View>

      {missions.missions.length === 0 ? (
        <AivoText
          style={[styles.muted, { color: colors.muted }]}
          testID="missions-empty"
        >
          {t("missions.empty")}
        </AivoText>
      ) : (
        <View testID="missions-list">
          {missions.missions.map((mission) => {
            const completed = mission.status === "COMPLETED";

            return (
              <View
                key={mission.id}
                style={[styles.mission, { borderTopColor: colors.line }]}
              >
                <View style={styles.missionLabel}>
                  <AivoText
                    style={[
                      styles.marker,
                      { color: completed ? colors.brand : colors.muted },
                    ]}
                  >
                    {completed ? "✓" : "○"}
                  </AivoText>

                  <AivoText
                    style={[
                      styles.missionTitle,
                      {
                        color: completed ? colors.muted : colors.ink,
                        textDecorationLine: completed ? "line-through" : "none",
                      },
                    ]}
                  >
                    {t(`missions.kind.${mission.kind}`)}
                  </AivoText>
                </View>

                <View style={styles.missionMeta}>
                  {!completed && mission.currentValue > 0 ? (
                    <AivoText style={[styles.muted, { color: colors.muted }]}>
                      {t("missions.mission.progress", {
                        current: Math.round(mission.currentValue),
                        target: Math.round(mission.target),
                        unit: t(`missions.unit.${mission.unit}`),
                      })}
                    </AivoText>
                  ) : null}

                  <AivoText style={[styles.xp, { color: colors.brand }]}>
                    {t("missions.mission.xp", { xp: mission.xpReward })}
                  </AivoText>
                </View>

                {!completed && mission.manual ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={pendingId === mission.id}
                    onPress={() => void complete(mission)}
                    style={[styles.complete, { borderColor: colors.line }]}
                    testID={`missions-complete-${mission.kind}`}
                  >
                    <AivoText style={[styles.completeText, { color: colors.ink }]}>
                      {t("missions.mission.manual")}
                    </AivoText>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    gap: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  streak: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1,
  },
  goalBlock: {
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 8,
  },
  goal: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  accent: {
    fontSize: 14,
    fontWeight: "700",
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
  },
  segments: {
    flexDirection: "row",
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: 999,
  },
  mission: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 12,
    gap: 6,
  },
  missionLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  marker: {
    fontSize: 16,
  },
  missionTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
  },
  missionMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  xp: {
    fontSize: 14,
    fontWeight: "700",
  },
  complete: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  completeText: {
    fontSize: 14,
    fontWeight: "600",
  },
  retry: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: "flex-start",
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
