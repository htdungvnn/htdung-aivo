import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";
import type { MissionRow } from "../view-model";

import { HomeCard } from "./home-card";

/**
 * The card of the missions of the day.
 *
 * The card shows the missions as the design of the Stitch project draws them:
 * a title, the XP the mission awards and the action that closes it. A
 * mission that is done keeps its row and shows the mark of the completion.
 *
 * Every number comes from the server. The card never awards XP and never
 * decides whether a mission is completed.
 */
export function HomeQuestCard({
  missions,
  onComplete,
  pendingId,
  testID,
}: {
  /** The missions of the day, as the card shows them. */
  missions: MissionRow[];
  /** Complete a mission by hand. */
  onComplete: (mission: MissionRow["mission"]) => void;
  /** The mission that is being completed. */
  pendingId: string | null;
  testID?: string;
}) {
  const styles = useStyles();

  return (
    <HomeCard testID={testID}>
      <View style={styles.list} testID={testID ? `${testID}-list` : undefined}>
        {missions.map((row) => (
          <QuestRow
            busy={pendingId === row.mission.id}
            key={row.mission.id}
            onComplete={onComplete}
            row={row}
          />
        ))}
      </View>
    </HomeCard>
  );
}

/**
 * One mission of the day.
 *
 * The row carries the title of the mission, the XP it awards and the action
 * that closes it. A mission that is done shows its mark and no action: the
 * day already knows.
 */
function QuestRow({
  row,
  busy,
  onComplete,
}: {
  row: MissionRow;
  busy: boolean;
  onComplete: (mission: MissionRow["mission"]) => void;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <View
      style={[styles.row, { backgroundColor: colors.surfaceLow }]}
      testID={`home-quest-${row.mission.kind}`}
    >
      <View style={styles.header}>
        <View style={styles.label}>
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: row.done
                  ? colors.brandSurface
                  : colors.surfaceHighest,
              },
            ]}
          >
            {row.done ? (
              <Ionicons color={colors.onBrand} name="checkmark" size={16} />
            ) : null}
          </View>

          <AivoText
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: row.done ? colors.muted : colors.ink,
                textDecorationLine: row.done ? "line-through" : "none",
              },
            ]}
          >
            {row.title}
          </AivoText>
        </View>

        <View style={[styles.xpPill, { backgroundColor: colors.surfaceHigh }]}>
          <AivoText style={[styles.xpText, { color: colors.brand }]}>
            {row.xp}
          </AivoText>
        </View>
      </View>

      {row.done ? (
        <View
          style={[styles.action, { backgroundColor: colors.surfaceHighest }]}
          testID={`home-quest-done-${row.mission.kind}`}
        >
          <Ionicons color={colors.brand} name="checkmark-circle" size={18} />
          <AivoText style={[styles.actionText, { color: colors.brand }]}>
            {t("stitch.missions.completedBadge")}
          </AivoText>
        </View>
      ) : row.manual ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => onComplete(row.mission)}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: colors.brandSurface },
            pressed && styles.pressed,
          ]}
          testID={`home-quest-complete-${row.mission.kind}`}
        >
          <Ionicons color={colors.onBrand} name="checkmark-circle" size={18} />
          <AivoText style={[styles.actionText, { color: colors.onBrand }]}>
            {t("stitch.missions.tapToComplete")}
          </AivoText>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * The styles of the card of the missions.
 */
function useStyles() {
  return StyleSheet.create({
    list: {
      gap: HomeSpacing.sm,
    },
    row: {
      gap: HomeSpacing.sm,
      borderRadius: HomeRadius.lg,
      padding: HomeSpacing.md,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
    },
    label: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
      flexShrink: 1,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      ...Typography.body,
      fontWeight: "500",
      flexShrink: 1,
    },
    xpPill: {
      paddingHorizontal: HomeSpacing.sm,
      paddingVertical: 4,
      borderRadius: HomeRadius.pill,
    },
    xpText: {
      ...Typography.caption,
      fontWeight: "700",
    },
    action: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: HomeSpacing.xs,
      paddingVertical: 10,
      paddingHorizontal: HomeSpacing.md,
      borderRadius: HomeRadius.pill,
      minHeight: 40,
    },
    actionText: {
      ...Typography.label,
    },
    pressed: {
      opacity: 0.8,
    },
  });
}
