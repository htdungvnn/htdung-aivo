import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { matchFont } from "@shopify/react-native-skia";
import {
  Bar,
  CartesianChart,
  type CartesianChartRenderArg,
} from "victory-native";

import type { ChartSeries } from "@aivo/types";
import { paletteFor, type ThemeMode } from "@aivo/theme";

import { useLocale } from "@/features/settings/locale-provider";

import {
  pivotSeries,
  shortDateLabel,
  yDomainOf,
  type ChartRow,
  type ChartSeriesSlot,
} from "./chart-data";

/**
 * The bar chart of AIVO.
 *
 * The component is presentation only: it draws the series the server sent and
 * never calculates a value of its own.
 */
export type AivoBarChartProps = {
  /** The series to draw. */
  series: ChartSeries[];
  /** The height of the chart, in pixels. */
  height?: number;
  /** The label of the chart, used by the accessible summary. */
  label: string;
  /** The theme the chart is drawn in. */
  mode: ThemeMode;
};

/**
 * The colors of the chart.
 */
function chartColors(mode: ThemeMode) {
  const palette = paletteFor(mode);

  return {
    brand: palette.brand,
    series: palette.series,
    line: palette.line,
    muted: palette.muted,
  };
}

/**
 * The font the axis uses.
 *
 * The axis of Victory Native draws its labels with a Skia font, so the chart
 * needs one. The system font keeps the chart free of an asset.
 */
const axisFont = matchFont({ fontSize: 10 });

export function AivoBarChart({
  series,
  height = 200,
  label,
  mode,
}: AivoBarChartProps) {
  const colors = chartColors(mode);
  const { locale } = useLocale();
  const { rows, slots } = useMemo(() => pivotSeries(series), [series]);
  const domain = yDomainOf(series);

  if (rows.length === 0) {
    return null;
  }

  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="image"
      style={[styles.container, { height }]}
      testID="aivo-bar-chart"
    >
      <CartesianChart<ChartRow, "date", ChartSeriesSlot>
        data={rows}
        domain={domain ? { y: domain } : undefined}
        domainPadding={{ top: 12, bottom: 12 }}
        xAxis={{
          formatXLabel: (value) => shortDateLabel(locale, String(value)),
          font: axisFont,
          labelColor: colors.muted,
          lineColor: colors.line,
          tickCount: 4,
        }}
        yAxis={[
          {
            domain: domain ?? undefined,
            font: axisFont,
            formatYLabel: (value) => Math.round(Number(value)).toString(),
            labelColor: colors.muted,
            lineColor: colors.line,
            tickCount: 4,
          },
        ]}
        xKey="date"
        yKeys={slots.slots}
      >
        {(args: CartesianChartRenderArg<ChartRow, ChartSeriesSlot>) => (
          <>
            {slots.slots.map((slot, index) => (
              <Bar
                barCount={rows.length}
                chartBounds={args.chartBounds}
                color={index === 0 ? colors.brand : colors.series}
                key={slot}
                points={args.points[slot] ?? []}
                roundedCorners={{ topLeft: 4, topRight: 4 }}
              />
            ))}
          </>
        )}
      </CartesianChart>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
});
