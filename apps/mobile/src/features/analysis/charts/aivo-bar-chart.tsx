import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import {
  Bar,
  CartesianChart,
  type CartesianChartRenderArg,
} from "victory-native";

import type { ChartSeries } from "@aivo/types";
import { paletteFor, type ThemeMode } from "@aivo/theme";

import { useLocale } from "@/features/settings/locale-provider";

import { axisFont } from "./chart-font";
import { ChartGpuNotice } from "./chart-gpu-notice";
import { useGpuAvailability } from "./use-gpu-availability";
import {
  pivotSeries,
  shortDateLabel,
  yAxisLabel,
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
  /**
   * The color of the first series, from `chartPaletteFor` of `@aivo/theme`.
   * Defaults to the brand.
   */
  color?: string;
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
 * The bar chart of AIVO.
 *
 * The component is presentation only: it draws the series the server sent and
 * never calculates a value of its own.
 */
export function AivoBarChart({
  series,
  height = 200,
  label,
  mode,
  color,
}: AivoBarChartProps) {
  const colors = chartColors(mode);
  const { locale } = useLocale();
  const { rows, slots } = useMemo(() => pivotSeries(series), [series]);
  const domain = yDomainOf(series);
  const font = axisFont();
  const { isChecking, canDraw } = useGpuAvailability();
  if (rows.length === 0) {
    return null;
  }

  // A device without a GPU would draw a blank canvas, so the chart says it
  // cannot be drawn instead of showing an empty box. While the check runs the
  // chart shows nothing, because the notice would flash before the chart.
  if (!canDraw) {
    return isChecking ? null : <ChartGpuNotice height={height} />;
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
          font,
          labelColor: colors.muted,
          lineColor: colors.line,
          tickCount: 4,
        }}
        yAxis={[
          {
            domain: domain ?? undefined,
            font,
            formatYLabel: (value) =>
              yAxisLabel(locale, Number(value), domain, 4),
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
                color={index === 0 ? (color ?? colors.brand) : colors.series}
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
