import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

import { HomeQuestRing } from "./home-quest-ring";

/**
 * The banner of the missions of the day.
 *
 * The banner answers one question: where does the day stand against the
 * daily goal. It carries the ring of the missions, the XP the user already
 * earned and the XP the goal asks for.
 *
 * Every number comes from the server: the banner never counts a mission and
 * never awards an XP.
 */
export function HomeQuestBanner({
  completedCount,
  totalCount,
  earnedXp,
  requiredXp,
  testID,
}: {
  /** The number of missions that are done. */
  completedCount: number;
  /** The number of missions of the day. */
  totalCount: number;
  /** The XP the user already earned today. */
  earnedXp: number;
  /** The XP the daily goal asks for. */
  requiredXp: number;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID={testID}
    >
      <View style={styles.body}>
        <View style={styles.eyebrowRow}>
          <Ionicons color={colors.brand} name="leaf" size={18} />
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("stitch.missions.title")}
          </AivoText>
        </View>

        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("stitch.missions.greeting")}
        </AivoText>

        <AivoText style={[styles.xp, { color: colors.muted }]}>
          {t("stitch.missions.xpProgress", { earned: earnedXp, required: requiredXp })}
        </AivoText>
      </View>

      {/*
        The ring of the missions.

        The share is the one the server already sent, so the ring and the
        counter can never disagree.
      */}
      <HomeQuestRing
        accessibilityLabel={t("stitch.missions.ringLabel", {
          completed: completedCount,
          total: totalCount,
        })}
        completed={completedCount}
        testID={testID ? `${testID}-ring` : undefined}
        total={totalCount}
      />
    </View>
  );
}

/**
 * The styles of the banner of the missions.
 */
function useStyles() {
  return StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.md,
      borderRadius: HomeRadius.card,
      padding: HomeSpacing.lg,
    },
    body: {
      flex: 1,
      gap: HomeSpacing.xs,
    },
    eyebrowRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.xs,
    },
    eyebrow: {
      ...Typography.eyebrow,
    },
    title: {
      ...Typography.subheading,
      fontWeight: "700",
    },
    xp: {
      ...Typography.small,
    },
  });
}
