"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartSeries } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { CHART_TOKENS, pivotSeries, shortDateLabel } from "./chart-data";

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
  /**
   * The color of the first series, one of `CHART_COLORS`. The other series
   * keep the neutral series color.
   */
  color?: string;
  /** `area` fills the space under the first series. */
  variant?: "line" | "area";
};

export function AivoLineChart({
  series,
  height = 220,
  label,
  target,
  color = CHART_TOKENS.brand,
  variant = "line",
}: AivoLineChartProps) {
  const { locale, t } = useLocale();
  const data = pivotSeries(series);
  const first = series[0];

  if (!first || data.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="aivo-line-chart"
      data-variant={variant}
      role="img"
      aria-label={label}
      style={{ height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        >
          <CartesianGrid
            stroke={CHART_TOKENS.line}
            strokeDasharray="2 6"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: CHART_TOKENS.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: CHART_TOKENS.line }}
            tickFormatter={(date: string) => shortDateLabel(locale, date)}
            minTickGap={24}
          />
          <YAxis
            tick={{ fill: CHART_TOKENS.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={40}
            domain={variant === "area" ? [0, "auto"] : ["auto", "auto"]}
          />
          <Tooltip
            contentStyle={{
              background: CHART_TOKENS.ink,
              border: `1px solid ${CHART_TOKENS.line}`,
              borderRadius: "0.75rem",
              fontSize: "0.75rem",
            }}
            labelStyle={{ color: CHART_TOKENS.muted }}
          />
          {target !== undefined && target !== null ? (
            <Line
              dataKey={() => target}
              stroke={CHART_TOKENS.muted}
              strokeDasharray="4 4"
              strokeWidth={1}
              dot={false}
              isAnimationActive={false}
              name={label}
            />
          ) : null}
          {series.map((entry, index) =>
            index === 0 && variant === "area" ? (
              <Area
                dataKey={entry.id}
                key={entry.id}
                type="monotone"
                stroke={color}
                strokeWidth={2}
                fill={color}
                fillOpacity={0.18}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls={false}
                isAnimationActive={false}
                name={t(entry.labelKey as TranslationKey)}
              />
            ) : (
              <Line
                dataKey={entry.id}
                key={entry.id}
                stroke={index === 0 ? color : CHART_TOKENS.series}
                strokeWidth={index === 0 ? 2 : 1.5}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls={false}
                isAnimationActive={false}
                name={t(entry.labelKey as TranslationKey)}
              />
            ),
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
