"use client";

/**
 * The progress bar of AIVO.
 *
 * The component is presentation only: it shows the progress the server
 * calculated. A progress that could not be calculated stays empty instead of
 * being shown as a zero, because a zero reads as "no progress at all".
 */
export type AivoProgressChartProps = {
  /** The progress, from 0 to 1. */
  value: number | null;
  /** The label of the metric. */
  label: string;
  /** The label of the current value. */
  valueLabel: string;
};

export function AivoProgressChart({
  value,
  label,
  valueLabel,
}: AivoProgressChartProps) {
  const percentage =
    value === null ? null : Math.max(0, Math.min(1, value)) * 100;

  return (
    <div data-testid="aivo-progress-chart">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm font-semibold tracking-wide text-brand/70">
          {label}
        </span>
        <span className="text-[1.0625rem] font-bold text-ink">{valueLabel}</span>
      </div>

      <div
        aria-label={`${label}: ${valueLabel}`}
        className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-mist"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage ?? undefined}
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-500"
          style={{ width: `${percentage ?? 0}%` }}
        />
      </div>
    </div>
  );
}
