"use client";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * A numeric answer with a stepper.
 *
 * The number input stays keyboard accessible and the stepper is a
 * convenience for the touchscreen case, not the only way to answer.
 */
export function NumberStepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  testId,
  typical,
}: {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit: string;
  testId?: string;
  /**
   * A typical value, shown as the placeholder of an unanswered field.
   *
   * The first press of a button starts from it, so reaching a usual value
   * never takes dozens of taps from the lowest allowed value.
   */
  typical?: number;
}) {
  const { t } = useLocale();
  const isAnswered = value !== null;
  const start = typical ?? min;
  const current = value ?? start;

  const apply = (next: number) => {
    onChange(Math.min(max, Math.max(min, next)));
  };

  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <label
        className="block text-sm font-semibold text-muted"
        htmlFor={testId ?? label}
      >
        {label}
      </label>
      <div className="mt-4 flex items-center justify-between gap-4">
        <button
          aria-label={t("a11y.decrease", { label: label.toLowerCase() })}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line text-xl font-semibold text-brand transition-colors hover:border-brand/40 hover:bg-mist disabled:opacity-40"
          disabled={isAnswered && current <= min}
          onClick={() => apply(current - step)}
          type="button"
        >
          &minus;
        </button>

        <div className="flex items-baseline gap-2">
          <input
            aria-label={label}
            className="w-20 bg-transparent text-center text-3xl font-bold text-ink outline-none placeholder:text-muted/40"
            data-testid={testId}
            id={testId ?? label}
            inputMode="numeric"
            max={max}
            min={min}
            onChange={(event) => {
              if (event.target.value.trim() === "") {
                return;
              }
              const parsed = Number(event.target.value);
              if (Number.isFinite(parsed)) {
                apply(parsed);
              }
            }}
            placeholder={String(start)}
            type="number"
            value={value ?? ""}
          />
          <span className="text-base font-medium text-muted">{unit}</span>
        </div>

        <button
          aria-label={t("a11y.increase", { label: label.toLowerCase() })}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line text-xl font-semibold text-brand transition-colors hover:border-brand/40 hover:bg-mist disabled:opacity-40"
          disabled={isAnswered && current >= max}
          onClick={() => apply(current + step)}
          type="button"
        >
          +
        </button>
      </div>
    </div>
  );
}
