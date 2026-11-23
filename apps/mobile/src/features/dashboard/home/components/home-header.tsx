import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

/**
 * The header of the Home dashboard.
 *
 * The header carries the title of the view, the streak of the user and the
 * date of the day. The streak is the number the user came for, so it sits
 * next to the title and never below it.
 */
export function HomeHeader({
  title,
  subtitle,
  streak,
  trailing,
  testID,
}: {
  /** The title of the view. */
  title: string;
  /** The line under the title, such as the date of the day. */
  subtitle?: string;
  /** The number of days the user reached the goal in a row. */
  streak?: number | null;
  /** The element at the end of the line of the subtitle. */
  trailing?: React.ReactNode;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <View style={styles.root} testID={testID}>
      <View style={styles.titleRow}>
        <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>

        {streak === null || streak === undefined ? null : (
          <View
            style={[styles.streak, { backgroundColor: colors.surfaceHigh }]}
            testID="home-streak"
          >
            <Ionicons color={colors.brand} name="flame" size={16} />
            <AivoText style={[styles.streakText, { color: colors.brand }]}>
              {t("dashboard.home.streak", { days: streak })}
            </AivoText>
          </View>
        )}
      </View>

      {subtitle || trailing ? (
        <View style={styles.metaRow}>
          {subtitle ? (
            <AivoText style={[styles.subtitle, { color: colors.muted }]}>
              {subtitle}
            </AivoText>
          ) : null}

          {trailing}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The styles of the header of the Home dashboard.
 */
function useStyles() {
  return StyleSheet.create({
    root: {
      gap: HomeSpacing.xs,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
    },
    title: {
      ...Typography.heading,
      flexShrink: 1,
    },
    streak: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: HomeSpacing.sm,
      paddingVertical: 6,
      borderRadius: HomeRadius.pill,
    },
    streakText: {
      ...Typography.caption,
      fontWeight: "700",
    },
    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
    },
    subtitle: {
      ...Typography.small,
      flexShrink: 1,
    },
  });
}
