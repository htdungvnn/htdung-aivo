"use client";

import { CHART_TOKENS, fillOf } from "./chart-data";

/**
 * The ring of AIVO.
 *
 * A ring answers one question: how far today stands against its target. The
 * progress comes from the server; the ring never divides a value by a target
 * of its own. A missing progress draws the empty track, so a day without data
 * never reads as a day at zero.
 *
 * The contract is the one of the Mobile ring; only the renderer differs.
 */
export type AivoRingProps = {
  /** The progress the server sent, from 0 to 1 and beyond. */
  progress: number | null;
  /** The number in the middle, already formatted. */
  value: string;
  /** The line under the number, such as "of 2,000 kcal". */
  caption?: string;
  /** The name of the ring, under it. */
  label: string;
  /** The sentence a screen reader announces. */
  accessibilityLabel: string;
  /** The diameter of the ring, in pixels. */
  size?: number;
  /** The thickness of the stroke, in pixels. */
  strokeWidth?: number;
  /** The color of the progress, one of `CHART_COLORS`. */
  color?: string;
  testId?: string;
};

export function AivoRing({
  progress,
  value,
  caption,
  label,
  accessibilityLabel,
  size = 112,
  strokeWidth = 10,
  color = CHART_TOKENS.brand,
  testId,
}: AivoRingProps) {
  const fill = fillOf(progress);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      aria-label={accessibilityLabel}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={fill === null ? undefined : Math.round(fill * 100)}
      className="flex flex-col items-center gap-2"
      data-testid={testId}
      role="progressbar"
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          aria-hidden="true"
          className="-rotate-90"
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          width={size}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            fill="none"
            r={radius}
            stroke="var(--aivo-mist)"
            strokeWidth={strokeWidth}
          />
          {fill !== null && fill > 0 ? (
            <circle
              cx={size / 2}
              cy={size / 2}
              fill="none"
              r={radius}
              stroke={color}
              strokeDasharray={`${circumference * fill} ${circumference}`}
              strokeLinecap="round"
              strokeWidth={strokeWidth}
            />
          ) : null}
        </svg>

        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center"
        >
          <span className="max-w-full truncate text-lg font-extrabold text-ink">
            {value}
          </span>
          {caption ? (
            <span className="max-w-full truncate text-xs text-muted">
              {caption}
            </span>
          ) : null}
        </div>
      </div>

      <span className="text-xs font-semibold text-muted">{label}</span>
    </div>
  );
}
