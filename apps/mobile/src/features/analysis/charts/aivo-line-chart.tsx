import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Line as SkiaLine, vec } from "react-native-skia";
import { runOnJS, useAnimatedReaction } from "react-native-reanimated";
import {
  Area,
  CartesianChart,
  Line,
  useChartPressState,
  type CartesianChartRenderArg,
} from "victory-native";

import type { ChartSeries } from "@aivo/types";
import { paletteFor, type ThemeMode } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";

import { axisFont } from "./chart-font";
import { ChartGpuNotice } from "./chart-gpu-notice";
import { useGpuAvailability } from "./use-gpu-availability";
import type { TranslationKey } from "@aivo/i18n";

import {
  pivotSeries,
  shortDateLabel,
  withAlpha,
  yAxisLabel,
  yDomainOf,
  type ChartRow,
  type ChartSeriesSlot,
} from "./chart-data";

/**
 * The line chart of AIVO.
 *
 * The component is presentation only: it draws the series the server sent and
 * never calculates a value of its own. A day without a measurement stays a
 * gap in the line instead of becoming a zero.
 */
export type AivoLineChartProps = {
  /** The series to draw. */
  series: ChartSeries[];
  /** The height of the chart, in pixels. */
  height?: number;
  /** The label of the chart, used by the accessible summary. */
  label: string;
  /** The value of the target line, when the metric has one. */
  target?: number | null;
  /** The theme the chart is drawn in. */
  mode: ThemeMode;
  /**
   * Fill the area under the first series.
   *
   * An area reads as a volume, so it suits a quantity that accumulates over
   * a day, such as minutes of training or grams of protein. A measurement
   * such as the weight stays a plain line.
   */
  area?: boolean;
  /**
   * The color of the first series, from `chartPaletteFor` of `@aivo/theme`.
   * Defaults to the brand, the color of the body.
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
    ink: palette.ink,
    mist: palette.mist,
  };
}

/**
 * The font the axis uses.
 *
 * The axis of Victory Native draws its labels with a Skia font, so the chart
 * needs one. The system font keeps the chart free of an asset.
 */

export function AivoLineChart({
  series,
  height = 200,
  label,
  target = null,
  mode,
  area = false,
  color,
}: AivoLineChartProps) {
  const colors = chartColors(mode);
  const primary = color ?? colors.brand;
  const { locale, t } = useLocale();
  const { rows, slots } = useMemo(() => pivotSeries(series), [series]);
  const domain = yDomainOf(series);
  const font = axisFont();

  const [pressedIndex, setPressedIndex] = useState<number | null>(null);
  const { isChecking, canDraw } = useGpuAvailability();

  const pressState = useChartPressState({
    x: "",
    y: { s0: 0, s1: 0, s2: 0, s3: 0 },
  });

  const { matchedIndex } = pressState.state;

  // The tooltip shows the value the server sent, so it reads the row of the
  // pressed day instead of calculating anything of its own.
  const onIndexChange = useCallback((index: number | null) => {
    setPressedIndex(index);
  }, []);

  useAnimatedReaction(
    () => matchedIndex.value,
    (index, previous) => {
      if (index !== previous) {
        runOnJS(onIndexChange)(index >= 0 ? index : null);
      }
    },
    // No dependency list: Reanimated ignores it on native and warned on
    // every render of a chart. `onIndexChange` is stable.
  );

  const pressedRow = pressedIndex === null ? undefined : rows[pressedIndex];

  if (rows.length === 0) {
    return null;
  }

  // A device without a GPU would draw a blank canvas, so the chart says it
  // cannot be drawn instead of showing an empty box. While the check runs the
  // chart shows nothing, because the notice would flash before the chart.
  if (!canDraw) {
    return isChecking ? null : <ChartGpuNotice height={height} />;
  }

  const yDomain = domainFor(domain, target);

  return (
    <View style={[styles.container, { height }]} testID="aivo-line-chart">
      <View
        accessibilityLabel={label}
        accessibilityRole="image"
        style={StyleSheet.absoluteFill}
      >
        <CartesianChart<ChartRow, "date", ChartSeriesSlot>
          chartPressState={pressState.state}
          data={rows}
          domain={yDomain ? { y: yDomain } : undefined}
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
              domain: yDomain ?? undefined,
              font,
              formatYLabel: (value) =>
                yAxisLabel(locale, Number(value), yDomain, 4),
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
              {target === null ? null : (
                <SkiaLine
                  color={colors.series}
                  p1={vec(args.chartBounds.left, args.yScale(target))}
                  p2={vec(args.chartBounds.right, args.yScale(target))}
                  strokeWidth={1}
                />
              )}

              {area && slots.slots[0] ? (
                <Area
                  color={withAlpha(primary, 0.22)}
                  curveType="linear"
                  points={args.points[slots.slots[0]] ?? []}
                  y0={args.chartBounds.bottom}
                />
              ) : null}

              {slots.slots.map((slot, index) => (
                <Line
                  color={index === 0 ? primary : colors.series}
                  curveType="linear"
                  key={slot}
                  points={args.points[slot] ?? []}
                  strokeWidth={index === 0 ? 2.5 : 1.5}
                />
              ))}
            </>
          )}
        </CartesianChart>
      </View>

      {pressedRow ? (
        <View
          pointerEvents="none"
          style={[styles.tooltip, { backgroundColor: colors.mist }]}
          testID="aivo-chart-tooltip"
        >
          <AivoText style={[styles.tooltipDate, { color: colors.muted }]}>
            {shortDateLabel(locale, pressedRow.date)}
          </AivoText>
          {slots.slots.map((slot, index) => {
            const value = pressedRow[slot];

            return (
              <AivoText
                key={slot}
                style={[styles.tooltipValue, { color: colors.ink }]}
              >
                {t((index === 0 ? series[0]?.labelKey : series[index]?.labelKey) as TranslationKey)}:{" "}
                {value === null || value === undefined
                  ? "—"
                  : `${Math.round(value * 10) / 10} ${series[index]?.unit ?? ""}`}
              </AivoText>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The bounds of the vertical axis, including the target line.
 *
 * The target is part of the bounds, so the line of the target is always
 * visible instead of being clipped away.
 */
function domainFor(
  domain: [number, number] | undefined,
  target: number | null,
): [number, number] | undefined {
  if (!domain) {
    return undefined;
  }

  if (target === null) {
    return domain;
  }

  return [Math.min(domain[0], target), Math.max(domain[1], target)];
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  tooltip: {
    position: "absolute",
    top: 0,
    right: 0,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 2,
  },
  tooltipDate: {
    fontSize: 12,
    fontWeight: "700",
  },
  tooltipValue: {
    fontSize: 12,
    fontWeight: "600",
  },
});
