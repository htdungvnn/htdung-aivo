"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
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
 * The bar chart of AIVO.
 *
 * The component is presentation only: it draws the series the server sent.
 */
export type AivoBarChartProps = {
  /** The series to draw. */
  series: ChartSeries[];
  /** The height of the chart, in pixels. */
  height?: number;
  /** The label of the chart, used by the accessible summary. */
  label: string;
  /** The color of the first series, one of `CHART_COLORS`. */
  color?: string;
};

export function AivoBarChart({
  series,
  height = 220,
  label,
  color = CHART_TOKENS.brand,
}: AivoBarChartProps) {
  const { locale, t } = useLocale();
  const data = pivotSeries(series);
  const first = series[0];

  if (!first || data.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="aivo-bar-chart"
      role="img"
      aria-label={label}
      style={{ height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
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
          />
          <Tooltip
            cursor={{ fill: CHART_TOKENS.line, opacity: 0.2 }}
            contentStyle={{
              background: CHART_TOKENS.ink,
              border: `1px solid ${CHART_TOKENS.line}`,
              borderRadius: "0.75rem",
              fontSize: "0.75rem",
            }}
            labelStyle={{ color: CHART_TOKENS.muted }}
          />
          {series.map((entry, index) => (
            <Bar
              dataKey={entry.id}
              key={entry.id}
              fill={index === 0 ? color : CHART_TOKENS.series}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
              name={t(entry.labelKey as TranslationKey)}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
