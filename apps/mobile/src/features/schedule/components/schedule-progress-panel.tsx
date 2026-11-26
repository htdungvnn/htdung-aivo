/**
 * The glass panel of the progress of the day.
 *
 * The panel carries three numbers of the day: the share of the activities
 * that are done, the calories that were eaten against the target of the
 * plan, and the calories the day is expected to burn.
 *
 * Every number comes from the server: the share is a formula of the engine
 * and the energy is the balance the engine computed. The panel never counts
 * an activity and never adds a calorie of its own, so the panel and the
 * timeline can never disagree.
 */

import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { scheduleDayProgress } from "@aivo/analytics";
import type { ScheduleDaySummary, ScheduleEnergyBalance } from "@aivo/types";
import { formatNumber } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { ScheduleRadius, ScheduleSpacing } from "../scale";
import { useScheduleColors } from "../theme";

/**
 * The panel of the progress of the day.
 */
export function ScheduleProgressPanel({
  summary,
  energy,
  testID,
}: {
  /** The summary of the day, as the engine counted it. */
  summary: ScheduleDaySummary;
  /** The energy of the day, when the server computed it. */
  energy?: ScheduleEnergyBalance | null;
  testID?: string;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { locale, t } = useLocale();

  // The share of the day is a formula of the engine, not of the panel.
  const progress = scheduleDayProgress(summary);

  /**
   * The calories the day is expected to burn.
   *
   * The balance of the engine counts the activities that are done and the
   * ones that are still to do; the summary carries the same estimate for the
   * day. The panel shows the first one that exists.
   */
  const burn = energy?.burnedCalories ?? summary.caloriesBurned;

  const hasIntake =
    energy !== null &&
    energy !== undefined &&
    energy.targetCalories !== null &&
    energy.remainingCalories !== null;

  return (
    <View
      style={[styles.panel, { borderColor: colors.line, backgroundColor: colors.surface }]}
      testID={testID}
    >
      <View style={styles.header}>
        <AivoText style={[styles.label, { color: colors.muted }]}>
          {t("stitch.schedule.progress", {
            completed: progress.completed,
            total: progress.total,
          })}
        </AivoText>

        <AivoText style={[styles.percent, { color: colors.brand }]}>
          {t("stitch.schedule.progressPercent", { percent: progress.percent })}
        </AivoText>
      </View>

      <View
        accessibilityLabel={t("stitch.schedule.progress", {
          completed: progress.completed,
          total: progress.total,
        })}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: progress.percent }}
        style={[styles.track, { backgroundColor: colors.mist }]}
      >
        <View
          style={[
            styles.fill,
            {
              backgroundColor: colors.brand,
              width: `${progress.percent}%`,
            },
          ]}
        />
      </View>

      {/*
        The energy of the day.

        The two rows sit under a line, so the panel reads as one card: the
        progress of the activities on top, the energy of the body below.
      */}
      {hasIntake ? (
        <View style={[styles.metrics, { borderTopColor: colors.line }]}>
          <View style={styles.metricRow}>
            <View style={[styles.metricIcon, { backgroundColor: colors.brandSurface }]}>
              <Ionicons color={colors.brand} name="restaurant" size={12} />
            </View>

            <AivoText style={[styles.metric, { color: colors.muted }]}>
              {t("stitch.schedule.energy.consumed", {
                consumed: formatNumber(locale, energy.consumedCalories),
                target: formatNumber(locale, energy.targetCalories ?? 0),
              })}
            </AivoText>

            <AivoText style={[styles.dot, { color: colors.muted }]}>·</AivoText>

            <AivoText style={[styles.metric, { color: colors.muted }]}>
              {t("stitch.schedule.energy.remaining", {
                remaining: formatNumber(locale, energy.remainingCalories ?? 0),
              })}
            </AivoText>
          </View>

          {burn !== null && burn > 0 ? (
            <View style={styles.metricRow}>
              <View style={[styles.metricIcon, { backgroundColor: colors.mist }]}>
                <Ionicons color={colors.accent} name="flame" size={12} />
              </View>

              <AivoText style={[styles.metric, { color: colors.muted }]}>
                {t("stitch.schedule.energy.burn", {
                  kcal: formatNumber(locale, Math.round(burn)),
                })}
              </AivoText>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The styles of the panel.
 */
function useStyles() {
  return StyleSheet.create({
    panel: {
      borderWidth: 1,
      borderRadius: ScheduleRadius.xl,
      padding: ScheduleSpacing.lg,
      gap: ScheduleSpacing.sm,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: ScheduleSpacing.sm,
    },
    label: {
      ...Typography.small,
    },
    percent: {
      ...Typography.small,
      fontWeight: "700",
    },
    track: {
      height: 8,
      borderRadius: ScheduleRadius.pill,
      overflow: "hidden",
    },
    fill: {
      height: "100%",
      borderRadius: ScheduleRadius.pill,
    },
    metrics: {
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingTop: ScheduleSpacing.sm,
      gap: 6,
    },
    metricRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    metricIcon: {
      width: 24,
      height: 24,
      borderRadius: ScheduleRadius.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    metric: {
      ...Typography.caption,
    },
    dot: {
      ...Typography.caption,
    },
  });
}
