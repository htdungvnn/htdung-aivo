"use client";

import { CHART_TOKENS, fillOf } from "./chart-data";

/**
 * One row of a meter.
 *
 * The value and the target are already formatted by the caller; the fill is
 * the progress the server sent.
 */
export type AivoMeterRow = {
  id: string;
  label: string;
  /** The progress the server sent, from 0 to 1 and beyond. */
  progress: number | null;
  /** The text at the end of the row, such as "62 / 120 g". */
  valueText: string;
  /** The sentence a screen reader announces. */
  accessibilityLabel: string;
  /** The color of the row, one of `CHART_COLORS`. */
  color?: string;
};

/**
 * The meter of AIVO.
 *
 * A meter compares several values with their own target on one scale: the
 * macros of the day, or the components of the score. A row past its target
 * keeps its color and gets an outline, so the excess never changes the hue a
 * user learned for the metric.
 */
export function AivoMeter({
  rows,
  testId,
}: {
  rows: AivoMeterRow[];
  testId?: string;
}) {
  return (
    <div className="flex flex-col gap-3" data-testid={testId}>
      {rows.map((row) => {
        const fill = fillOf(row.progress);
        const isOver = row.progress !== null && row.progress > 1;

        return (
          <div
            aria-label={row.accessibilityLabel}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={fill === null ? undefined : Math.round(fill * 100)}
            className="flex flex-col gap-1.5"
            data-over={isOver ? "true" : undefined}
            data-testid={testId ? `${testId}-${row.id}` : undefined}
            key={row.id}
            role="progressbar"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-ink">{row.label}</span>
              <span className="text-xs text-muted">{row.valueText}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-mist">
              {fill !== null && fill > 0 ? (
                <div
                  className={
                    isOver
                      ? "h-full rounded-full border-2 border-ink"
                      : "h-full rounded-full"
                  }
                  style={{
                    width: `${fill * 100}%`,
                    background: row.color ?? CHART_TOKENS.brand,
                  }}
                />
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
