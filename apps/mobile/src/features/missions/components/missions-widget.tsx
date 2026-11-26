import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { Typography } from "@/constants/typography";
import { ForestRadius } from "@/constants/forest-scale";
import { useLocale } from "@/features/settings/locale-provider";
import { useForestColors } from "@/hooks/use-forest-colors";

import { useMissions } from "../hooks/use-missions";
import { missionAction } from "./mission-action";

/**
 * The daily missions widget.
 *
 * The widget is the smallest thing that tells the user where the day stands:
 * the streak, the progress towards the daily goal and the missions that are
 * left.
 *
 * The progress is a ring, the way the design of the Stitch project draws it:
 * the user sees how many missions are left instead of reading a percentage.
 *
 * Every number comes from the server. The widget never awards XP and never
 * decides whether a mission is completed.
 */
export function MissionsWidget() {
  const { t } = useLocale();
  const router = useRouter();
  const colors = useForestColors();
  const { missions, isLoading, hasError, pendingId, reload, complete } =
    useMissions();

  if (isLoading && !missions) {
    return (
      <Panel testID="missions-widget">
        <ActivityIndicator color={colors.brand} />
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("missions.loading")}
        </AivoText>
      </Panel>
    );
  }

  if (hasError && !missions) {
    return (
      <Panel title={t("missions.title")} testID="missions-widget">
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="missions-error"
          title={t("missions.loadFailed")}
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

  return (
    <Panel title={t("missions.title")} testID="missions-widget">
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
                    mission.status === "COMPLETED" ? colors.brand : colors.line,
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
        ) : (progress.remainingXp ?? 0) > 0 ? (
          <AivoText
            style={[styles.muted, { color: colors.muted }]}
            testID="missions-goal-left"
          >
            {t("missions.goal.xpLeft", { xp: progress.remainingXp ?? 0 })}
          </AivoText>
        ) : progress.remainingXp === undefined && remaining > 0 ? (
          // An older API carries no remaining XP: the count is the fallback.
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
        <EmptyState
          description={t("missions.empty")}
          testID="missions-empty"
          title=""
        />
      ) : (
        <View testID="missions-list">
          {missions.missions.map((mission) => {
            const completed = mission.status === "COMPLETED";
            const action = missionAction(mission);

            return (
              <View
                key={mission.id}
                style={[styles.mission, { borderTopColor: colors.line }]}
              >
                <View style={styles.missionLabel}>
                  <View
                    style={[
                      styles.marker,
                      {
                        backgroundColor: completed
                          ? colors.brandSurface
                          : colors.surfaceHigh,
                      },
                    ]}
                  >
                    {completed ? (
                      <Ionicons
                        color={colors.onBrand}
                        name="checkmark"
                        size={14}
                      />
                    ) : null}
                  </View>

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
                    style={({ pressed }) => [
                      styles.complete,
                      { borderColor: colors.line },
                      pressed && styles.pressed,
                    ]}
                    testID={`missions-complete-${mission.kind}`}
                  >
                    <AivoText style={[styles.completeText, { color: colors.ink }]}>
                      {t("missions.mission.manual")}
                    </AivoText>
                  </Pressable>
                ) : null}

                {action ? (
                  <Pressable
                    accessibilityLabel={t("navigation.missionAction.label", {
                      action: t(`navigation.quickActions.${action.labelAction}`),
                      mission: t(`missions.kind.${mission.kind}`),
                    })}
                    accessibilityRole="link"
                    onPress={() => router.push(action.href)}
                    style={({ pressed }) => [
                      styles.complete,
                      { borderColor: colors.line },
                      pressed && styles.pressed,
                    ]}
                    testID={`missions-action-${mission.kind}`}
                  >
                    <AivoText style={[styles.completeText, { color: colors.ink }]}>
                      {t(`navigation.quickActions.${action.labelAction}`)}
                    </AivoText>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    ...Typography.eyebrow,
  },
  goalBlock: {
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 8,
  },
  goal: {
    ...Typography.heading,
  },
  accent: {
    ...Typography.small,
    fontWeight: "700",
  },
  muted: {
    ...Typography.small,
  },
  segments: {
    flexDirection: "row",
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: ForestRadius.pill,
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
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  missionTitle: {
    ...Typography.body,
    flex: 1,
  },
  missionMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  xp: {
    ...Typography.small,
    fontWeight: "700",
  },
  complete: {
    borderWidth: 1,
    borderRadius: ForestRadius.pill,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  completeText: {
    ...Typography.small,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.8,
  },
});
