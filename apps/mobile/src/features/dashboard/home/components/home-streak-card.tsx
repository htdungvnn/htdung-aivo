import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

/**
 * The card of the streak of the day.
 *
 * The card answers one question: how many days in a row did the user keep
 * the promise. It carries the count of the days, the flame and the hint that
 * tells the user what is left to keep the streak alive.
 *
 * The card never awards the streak and never decides whether a day counts:
 * the server owns both.
 */
export function HomeStreakCard({
  days,
  onPressHistory,
  testID,
}: {
  /** The number of days the user reached the goal in a row. */
  days: number;
  /** Open the history of the streak. */
  onPressHistory: () => void;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  const alive = days > 0;

  return (
    <>
      <View
        style={[styles.card, { backgroundColor: colors.surfaceHigh }]}
        testID={testID}
      >
        <View style={styles.body}>
          <AivoText style={[styles.title, { color: colors.brand }]}>
            {t("missions.streak.title")}
          </AivoText>

          <View style={styles.countRow}>
            <AivoText style={[styles.count, { color: colors.ink }]}>
              {days}
            </AivoText>
            <AivoText style={[styles.unit, { color: colors.muted }]}>
              {t("missions.streak.unit")}
            </AivoText>
          </View>

          <AivoText style={[styles.hint, { color: colors.muted }]}>
            {alive
              ? t("stitch.missions.streakAlive")
              : t("stitch.missions.streakHint")}
          </AivoText>
        </View>

        <View
          style={[
            styles.icon,
            {
              backgroundColor: alive
                ? colors.surfaceHighest
                : colors.surfaceHighest,
            },
          ]}
        >
          <Ionicons
            color={colors.brand}
            name={alive ? "flame" : "time"}
            size={26}
          />
        </View>
      </View>

      {/*
        The history of the streak.

        The button opens the calendar of the streak, where the user sees
        every day of the month and its state.
      */}
      <Pressable
        accessibilityRole="button"
        onPress={onPressHistory}
        style={({ pressed }) => [
          styles.history,
          { backgroundColor: colors.surface },
          pressed && styles.pressed,
        ]}
        testID={testID ? `${testID}-history` : undefined}
      >
        <Ionicons color={colors.brand} name="time" size={20} />
        <AivoText style={[styles.historyText, { color: colors.ink }]}>
          {t("stitch.missions.history")}
        </AivoText>
      </Pressable>
    </>
  );
}

/**
 * The styles of the card of the streak.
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
    title: {
      ...Typography.label,
    },
    countRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: HomeSpacing.sm,
    },
    count: {
      ...Typography.metric,
    },
    unit: {
      ...Typography.body,
    },
    hint: {
      ...Typography.small,
    },
    icon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
    },
    history: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: HomeSpacing.sm,
      paddingVertical: HomeSpacing.md,
      paddingHorizontal: HomeSpacing.lg,
      borderRadius: HomeRadius.card,
      minHeight: 48,
    },
    historyText: {
      ...Typography.label,
      letterSpacing: 0.4,
    },
    pressed: {
      opacity: 0.8,
    },
  });
}
