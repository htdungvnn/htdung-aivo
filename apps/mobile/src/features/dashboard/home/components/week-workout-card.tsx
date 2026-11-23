import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import type { ChartSeries } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { AivoLineChart } from "@/features/analysis/charts/aivo-line-chart";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

import { HomeCard } from "./home-card";

/**
 * One metric of the week.
 */
export type WeekMetric = {
  /** The name of the metric. */
  label: string;
  /** The value of the metric, already formatted. */
  value: string;
  /** The note under the value. */
  note: string | null;
  /** True when the value is the one the user came for. */
  highlight?: boolean;
};

/**
 * The card of the training of the week.
 *
 * The card shows the four numbers of the week and the minutes of every day
 * as an area. The numbers come from the server: the card never divides a
 * value by a target of its own.
 */
export function WeekWorkoutCard({
  metrics,
  durationSeries,
  testID,
}: {
  /** The four numbers of the week. */
  metrics: WeekMetric[];
  /** The minutes of every day of the period. */
  durationSeries: ChartSeries;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const styles = useStyles();

  return (
    <View style={styles.section} testID={testID}>
      <View style={styles.sectionHeader}>
        <Ionicons color={colors.brand} name="barbell" size={20} />
        <AivoText style={[styles.sectionTitle, { color: colors.ink }]}>
          {t("dashboard.home.week.workout")}
        </AivoText>
      </View>

      <HomeCard>
        <View style={styles.grid}>
          {metrics.map((metric) => (
            <View
              key={metric.label}
              style={[styles.tile, { backgroundColor: colors.surface }]}
            >
              <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
                {metric.label}
              </AivoText>
              <View style={styles.tileRow}>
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
            </View>
          ))}
        </View>

        {durationSeries.points.length === 0 ? (
          <AivoText style={[styles.empty, { color: colors.muted }]}>
            {t("dashboard.empty")}
          </AivoText>
        ) : (
          <>
            <AivoText style={[styles.chartTitle, { color: colors.ink }]}>
              {t("dashboard.home.week.duration")}
            </AivoText>
            <AivoLineChart
              area
              color={colors.brand}
              height={140}
              label={t("dashboard.home.week.duration")}
              mode={mode}
              series={[durationSeries]}
            />
          </>
        )}
      </HomeCard>
    </View>
  );
}

/**
 * The styles of the card of the training of the week.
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
      flexWrap: "wrap",
      gap: HomeSpacing.sm,
    },
    tile: {
      flexGrow: 1,
      flexBasis: "45%",
      gap: 4,
      padding: HomeSpacing.md,
      borderRadius: HomeRadius.lg,
    },
    tileLabel: {
      ...Typography.caption,
    },
    tileRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: HomeSpacing.xs,
    },
    tileValue: {
      ...Typography.metric,
    },
    tileNote: {
      ...Typography.caption,
      flexShrink: 1,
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
