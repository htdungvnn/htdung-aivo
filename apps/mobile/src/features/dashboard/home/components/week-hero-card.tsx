import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";
import type { WeekDay } from "../view-model";

import { HomeCard } from "./home-card";

/**
 * The hero of the week.
 *
 * The card shows how many days of the week reached the goal and the state
 * of every day of the week. The days come from the calendar of the streak,
 * so the card never decides whether a day counts.
 */
export function WeekHeroCard({
  days,
  reached,
  total,
  trend,
  testID,
}: {
  /** The days of the week. */
  days: WeekDay[];
  /** The days that reached the goal. */
  reached: number;
  /** The number of days of the week. */
  total: number;
  /** The trend against the week before, already written for the visitor. */
  trend: string | null;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <HomeCard testID={testID}>
      <View style={styles.header}>
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("dashboard.home.week.progress")}
        </AivoText>

        {trend ? (
          <View style={[styles.trend, { backgroundColor: colors.surfaceHigh }]}>
            <Ionicons color={colors.brand} name="trending-up" size={14} />
            <AivoText style={[styles.trendText, { color: colors.brand }]}>{trend}</AivoText>
          </View>
        ) : null}
      </View>

      <View style={styles.countRow}>
        <AivoText style={[styles.count, { color: colors.ink }]}>
          {`${reached}/${total}`}
        </AivoText>
        <AivoText style={[styles.countLabel, { color: colors.muted }]}>
          {t("dashboard.home.week.daysReachedLabel")}
        </AivoText>
      </View>

      <View style={styles.days} testID="home-week-days">
        {days.map((day) => (
          <View key={day.date} style={styles.day}>
            <View
              accessibilityLabel={`${day.label}: ${t(
                `missions.calendar.${day.state.toLowerCase()}` as never,
              )}`}
              style={[
                styles.dot,
                dotColor(day.state, colors),
                day.isToday ? styles.dotToday : null,
              ]}
              testID={`home-week-day-${day.date}`}
            >
              {day.state === "COMPLETED" ? (
                <Ionicons
                  color={colors.onBrand}
                  name="checkmark"
                  size={16}
                />
              ) : day.state === "PROTECTED" ? (
                <Ionicons color={colors.ink} name="snow" size={14} />
              ) : day.state === "MISSED" ? (
                <Ionicons color={colors.muted} name="remove" size={14} />
              ) : null}
            </View>

            <AivoText
              numberOfLines={1}
              style={[
                styles.dayLabel,
                { color: day.isToday ? colors.brand : colors.muted },
              ]}
            >
              {day.label}
            </AivoText>
          </View>
        ))}
      </View>
    </HomeCard>
  );
}

/**
 * The color of the dot of a day of the week.
 */
function dotColor(
  state: WeekDay["state"],
  colors: ReturnType<typeof useHomeColors>,
) {
  switch (state) {
    case "COMPLETED":
      return { backgroundColor: colors.brandSurface };
    case "PROTECTED":
      return { backgroundColor: colors.surfaceHighest };
    case "MISSED":
      return { backgroundColor: colors.surfaceHighest };
    case "PENDING":
      return { backgroundColor: colors.surfaceLow };
    default:
      return { backgroundColor: colors.surfaceLow };
  }
}

/**
 * The styles of the hero of the week.
 */
function useStyles() {
  const colors = useHomeColors();

  return StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
    },
    eyebrow: {
      ...Typography.eyebrow,
    },
    trend: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: HomeSpacing.sm,
      paddingVertical: 6,
      borderRadius: HomeRadius.pill,
    },
    trendText: {
      ...Typography.caption,
      fontWeight: "700",
    },
    countRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: HomeSpacing.sm,
    },
    count: {
      ...Typography.display,
    },
    countLabel: {
      ...Typography.body,
    },
    days: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: HomeSpacing.xs,
    },
    day: {
      alignItems: "center",
      gap: 6,
      flex: 1,
    },
    dot: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    dotToday: {
      borderWidth: 2,
      borderColor: colors.brand,
    },
    dayLabel: {
      ...Typography.caption,
      fontSize: 11,
    },
  });
}
