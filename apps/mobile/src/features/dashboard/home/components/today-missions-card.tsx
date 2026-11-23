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
 * The card shows the progress towards the daily goal in XP and the missions
 * that are left. Every XP value comes from the server: the card never awards
 * XP and never decides whether a mission is completed.
 */
export function TodayMissionsCard({
  missions,
  earnedXp,
  requiredXp,
  onComplete,
  pendingId,
  testID,
}: {
  /** The missions of the day, as the card shows them. */
  missions: MissionRow[];
  /** The XP the user already earned today. */
  earnedXp: number;
  /** The XP the daily goal asks for. */
  requiredXp: number;
  /** Complete a mission by hand. */
  onComplete: (mission: MissionRow["mission"]) => void;
  /** The mission that is being completed. */
  pendingId: string | null;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  const fill = requiredXp > 0 ? Math.min(1, earnedXp / requiredXp) : 0;

  return (
    <HomeCard
      icon={
        <Ionicons color={colors.brand} name="trophy" size={18} />
      }
      testID={testID}
      title={t("dashboard.home.section.missions")}
      trailing={
        <AivoText style={[styles.xp, { color: colors.brand }]}>
          {t("dashboard.home.xp", { earned: earnedXp, required: requiredXp })}
        </AivoText>
      }
    >
      <View
        accessibilityLabel={t("dashboard.home.xp", {
          earned: earnedXp,
          required: requiredXp,
        })}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(fill * 100),
        }}
        style={[styles.xpTrack, { backgroundColor: colors.surfaceLowest }]}
        testID="home-missions-xp"
      >
        <View
          style={[
            styles.xpFill,
            { backgroundColor: colors.brandSurface, width: `${fill * 100}%` },
          ]}
        />
      </View>

      <View style={styles.list} testID="home-missions-list">
        {missions.map((row) => (
          <View
            key={row.mission.id}
            style={[styles.row, { backgroundColor: colors.surfaceLow }]}
            testID={`home-mission-${row.mission.kind}`}
          >
            <View
              style={[
                styles.marker,
                {
                  backgroundColor: row.done
                    ? colors.brandSurface
                    : colors.surfaceHigh,
                },
              ]}
            >
              <Ionicons
                color={row.done ? colors.onBrand : colors.brand}
                name={row.done ? "checkmark" : "ellipse-outline"}
                size={14}
              />
            </View>

            <View style={styles.rowBody}>
              <AivoText numberOfLines={1} style={[styles.rowTitle, { color: colors.ink }]}>
                {row.title}
              </AivoText>
              <AivoText
                numberOfLines={1}
                style={[styles.rowMeta, { color: colors.muted }]}
              >
                {row.done ? row.xp : `${row.progress} · ${row.xp}`}
              </AivoText>
            </View>

            {row.done ? (
              <AivoText style={[styles.done, { color: colors.muted }]}>
                {t("dashboard.home.mission.done")}
              </AivoText>
            ) : row.manual ? (
              <Pressable
                accessibilityRole="button"
                disabled={pendingId === row.mission.id}
                onPress={() => onComplete(row.mission)}
                style={[
                  styles.action,
                  { backgroundColor: colors.brandSurface },
                ]}
                testID={`home-mission-complete-${row.mission.kind}`}
              >
                <AivoText style={[styles.actionText, { color: colors.onBrand }]}>
                  {t("dashboard.home.mission.log")}
                </AivoText>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
    </HomeCard>
  );
}

/**
 * The styles of the card of the missions.
 */
function useStyles() {
  return StyleSheet.create({
    xp: {
      ...Typography.label,
      fontWeight: "700",
    },
    xpTrack: {
      height: 8,
      borderRadius: HomeRadius.pill,
      overflow: "hidden",
    },
    xpFill: {
      height: "100%",
      borderRadius: HomeRadius.pill,
    },
    list: {
      gap: HomeSpacing.sm,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
      paddingHorizontal: HomeSpacing.md,
      paddingVertical: HomeSpacing.sm,
      borderRadius: HomeRadius.lg,
    },
    marker: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    rowBody: {
      flex: 1,
      gap: 2,
    },
    rowTitle: {
      ...Typography.small,
      fontWeight: "600",
    },
    rowMeta: {
      ...Typography.caption,
    },
    done: {
      ...Typography.caption,
    },
    action: {
      paddingHorizontal: HomeSpacing.md,
      paddingVertical: 8,
      borderRadius: HomeRadius.pill,
      minHeight: 40,
      justifyContent: "center",
    },
    actionText: {
      ...Typography.caption,
      fontWeight: "700",
    },
  });
}
