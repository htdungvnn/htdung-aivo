import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import type { ChartSeries } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { AivoBarChart } from "@/features/analysis/charts/aivo-bar-chart";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

import { HomeCard } from "./home-card";
import type { WeekMetric } from "./week-workout-card";

/**
 * The card of the nutrition of the week.
 *
 * The card shows the two numbers of the week and the calories of every day
 * against the target. Every number comes from the server.
 */
export function WeekNutritionCard({
  metrics,
  caloriesSeries,
  target,
  testID,
}: {
  /** The two numbers of the week. */
  metrics: WeekMetric[];
  /** The calories of every day of the period. */
  caloriesSeries: ChartSeries;
  /** The calorie target of the day. */
  target: number | null;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const styles = useStyles();

  return (
    <View style={styles.section} testID={testID}>
      <View style={styles.sectionHeader}>
        <Ionicons color={colors.brand} name="restaurant" size={20} />
        <AivoText style={[styles.sectionTitle, { color: colors.ink }]}>
          {t("dashboard.home.week.nutrition")}
        </AivoText>
      </View>

      <HomeCard>
        <View style={styles.grid}>
          {metrics.map((metric) => (
            <View
              key={metric.label}
              style={[styles.tile, { backgroundColor: colors.surfaceLow }]}
            >
              <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
                {metric.label}
              </AivoText>
              <AivoText
                style={[
                  styles.tileValue,
                  { color: metric.highlight ? colors.brand : colors.ink },
                ]}
              >
                {metric.value}
              </AivoText>
              {metric.note ? (
                <AivoText style={[styles.tileNote, { color: colors.muted }]}>
                  {metric.note}
                </AivoText>
              ) : null}
            </View>
          ))}
        </View>

        {caloriesSeries.points.length === 0 ? (
          <AivoText style={[styles.empty, { color: colors.muted }]}>
            {t("dashboard.empty")}
          </AivoText>
        ) : (
          <>
            <View style={styles.chartHeader}>
              <AivoText style={[styles.chartTitle, { color: colors.ink }]}>
                {t("dashboard.home.week.calories")}
              </AivoText>
            </View>
            <AivoBarChart
              color={colors.brandSurface}
              height={140}
              label={t("dashboard.home.week.calories")}
              mode={mode}
              series={[caloriesSeries]}
            />
          </>
        )}
      </HomeCard>
    </View>
  );
}

/**
 * The styles of the card of the nutrition of the week.
 */
function useStyles() {
  return StyleSheet.create({
    section: {
      gap: HomeSpacing.md,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
    },
    sectionTitle: {
      ...Typography.label,
      fontWeight: "700",
      letterSpacing: 0.8,
      textTransform: "uppercase",
    },
    grid: {
      flexDirection: "row",
      gap: HomeSpacing.md,
    },
    tile: {
      flex: 1,
      gap: 4,
      padding: HomeSpacing.md,
      borderRadius: HomeRadius.lg,
    },
    tileLabel: {
      ...Typography.caption,
    },
    tileValue: {
      ...Typography.metric,
    },
    tileNote: {
      ...Typography.caption,
    },
    chartHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
    },
    chartTitle: {
      ...Typography.small,
      fontWeight: "700",
    },
    empty: {
      ...Typography.small,
    },
  });
}
