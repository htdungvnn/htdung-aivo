import { Pressable, StyleSheet, View } from "react-native";

import type { DashboardBodyMetric } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import { paletteFor } from "@aivo/theme";

import { MIN_TOUCH_TARGET } from "../theme";

/**
 * The metrics the body chart can show.
 *
 * The metrics are the ones the API accepts, so the switch never offers a
 * metric the server would refuse.
 */
export const BODY_METRICS: readonly DashboardBodyMetric[] = ["weight", "bmi"];

/**
 * The switch of the metric of the body.
 *
 * The switch lets the user read the chart of the weight or the chart of the
 * body mass index. It only shows a metric the data of the user supports, so
 * a user without a height never sees a body mass index that cannot be
 * computed.
 */
export function BodyMetricSwitch({
  available,
  selected,
  onSelect,
}: {
  /** The metrics the data of the user supports. */
  available: readonly DashboardBodyMetric[];
  /** The metric that is currently shown. */
  selected: DashboardBodyMetric;
  /** Change the metric of the chart. */
  onSelect: (metric: DashboardBodyMetric) => void;
}) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const shown = BODY_METRICS.filter((metric) => available.includes(metric));

  if (shown.length < 2) {
    return null;
  }

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.row, { backgroundColor: colors.mist }]}
      testID="dashboard-body-metric-switch"
    >
      {shown.map((metric) => {
        const isSelected = metric === selected;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            key={metric}
            onPress={() => onSelect(metric)}
            style={({ pressed }) => [
              styles.item,
              isSelected
                ? { backgroundColor: colors.surface, borderColor: colors.line }
                : null,
              pressed ? styles.pressed : null,
            ]}
            testID={`dashboard-body-metric-${metric}`}
          >
            <AivoText
              style={[
                styles.itemText,
                { color: isSelected ? colors.ink : colors.muted },
              ]}
            >
              {t(
                metric === "bmi"
                  ? "dashboard.body.metric.bmi"
                  : "dashboard.body.metric.weight",
              )}
            </AivoText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    borderRadius: FeatureRadius.pill,
    padding: 3,
    gap: 3,
  },
  item: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET - 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: FeatureRadius.pill,
    borderWidth: 1,
    borderColor: "transparent",
  },
  itemText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.6,
  },
});
