import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

import { HomeCard } from "./home-card";

/**
 * The card of the workout of the day.
 *
 * The card shows the workout the plan of the day carries and the way into
 * it. The plan comes from the server; the card never decides what the user
 * trains today.
 */
export function TodayWorkoutCard({
  title,
  duration,
  description,
  onStart,
  testID,
}: {
  /** The name of the workout, already written for the visitor. */
  title: string | null;
  /** The length of the workout, in minutes. */
  duration: number | null;
  /** The explanation of the workout. */
  description: string | null;
  /** Start the workout. */
  onStart: () => void;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <HomeCard
      icon={<Ionicons color={colors.brand} name="barbell" size={18} />}
      testID={testID}
      title={t("dashboard.home.section.workout")}
      trailing={
        duration === null ? null : (
          <View style={[styles.tag, { backgroundColor: colors.surfaceHigh }]}>
            <AivoText style={[styles.tagText, { color: colors.tertiary }]}>
              {t("dashboard.home.workout.minutes", { minutes: duration })}
            </AivoText>
          </View>
        )
      }
    >
      {title === null ? (
        <AivoText style={[styles.empty, { color: colors.muted }]}>
          {t("dashboard.home.workout.empty")}
        </AivoText>
      ) : (
        <View style={[styles.row, { backgroundColor: colors.surfaceLow }]}>
          <View style={styles.rowBody}>
            <View style={styles.rowHeader}>
              <AivoText
                numberOfLines={1}
                style={[styles.rowTitle, { color: colors.ink }]}
              >
                {title}
              </AivoText>
              {duration === null ? null : (
                <View style={[styles.tag, { backgroundColor: colors.surfaceHigh }]}>
                  <AivoText style={[styles.tagText, { color: colors.brand }]}>
                    {t("dashboard.home.workout.minutes", { minutes: duration })}
                  </AivoText>
                </View>
              )}
            </View>

            {description ? (
              <AivoText
                numberOfLines={2}
                style={[styles.rowMeta, { color: colors.muted }]}
              >
                {description}
              </AivoText>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={onStart}
            style={[styles.start, { backgroundColor: colors.brandSurface }]}
            testID="home-start-workout"
          >
            <Ionicons color={colors.onBrand} name="play" size={14} />
            <AivoText style={[styles.startText, { color: colors.onBrand }]}>
              {t("dashboard.home.workout.start")}
            </AivoText>
          </Pressable>
        </View>
      )}
    </HomeCard>
  );
}

/**
 * The styles of the card of the workout.
 */
function useStyles() {
  return StyleSheet.create({
    tag: {
      paddingHorizontal: HomeSpacing.sm,
      paddingVertical: 4,
      borderRadius: HomeRadius.pill,
    },
    tagText: {
      ...Typography.caption,
      fontWeight: "700",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
      padding: HomeSpacing.md,
      borderRadius: HomeRadius.lg,
    },
    rowBody: {
      flex: 1,
      gap: 4,
    },
    rowHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
    },
    rowTitle: {
      ...Typography.small,
      fontWeight: "700",
      flexShrink: 1,
    },
    rowMeta: {
      ...Typography.caption,
    },
    empty: {
      ...Typography.small,
    },
    start: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: HomeSpacing.md,
      paddingVertical: 10,
      borderRadius: HomeRadius.pill,
      minHeight: 40,
    },
    startText: {
      ...Typography.caption,
      fontWeight: "700",
    },
  });
}
