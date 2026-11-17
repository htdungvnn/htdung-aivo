"use client";

import { useState } from "react";

import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { SAMPLE_TARGETS, SAMPLE_WEEK } from "./demo-data";

const DAY_KEYS = [
  "landing.day.0",
  "landing.day.1",
  "landing.day.2",
  "landing.day.3",
  "landing.day.4",
  "landing.day.5",
  "landing.day.6",
] as const;

const DAY_LONG_KEYS = [
  "landing.dayLong.0",
  "landing.dayLong.1",
  "landing.dayLong.2",
  "landing.dayLong.3",
  "landing.dayLong.4",
  "landing.dayLong.5",
  "landing.dayLong.6",
] as const;

/**
 * The fill of a track: the share of the target, never past the end of the
 * track. It places a bar of the sample; it is not a metric of a user.
 */
function fillOf(value: number, target: number): string {
  return `${Math.min(100, (value / target) * 100)}%`;
}

/**
 * The day explorer of the landing page.
 *
 * The visitor picks a day of the sample week, and both cards follow: what
 * was eaten against the targets of the day, and the workout of that day. The
 * two cards answer to one choice, which is the point of the section: the
 * meals and the training belong to the same plan.
 */
export function DayExplorer() {
  const { locale, t } = useLocale();
  const [dayIndex, setDayIndex] = useState(0);
  const day = SAMPLE_WEEK[dayIndex]!;

  const macros = [
    { key: "landing.protein", value: day.protein, target: SAMPLE_TARGETS.protein },
    { key: "landing.carbs", value: day.carbs, target: SAMPLE_TARGETS.carbs },
    { key: "landing.fat", value: day.fat, target: SAMPLE_TARGETS.fat },
  ] as const;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          aria-label={t("landing.pickDay")}
          className="flex flex-wrap gap-1.5"
          role="group"
        >
          {DAY_KEYS.map((key, index) => (
            <button
              aria-pressed={index === dayIndex}
              className={`h-11 min-w-11 rounded-full px-3 text-[0.9375rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                index === dayIndex
                  ? "bg-brand-surface text-white"
                  : "border border-line bg-surface text-muted hover:text-ink"
              }`}
              key={key}
              onClick={() => setDayIndex(index)}
              type="button"
            >
              {t(key)}
            </button>
          ))}
        </div>

        <span className="rounded-full border border-line px-3 py-1 text-[0.8125rem] font-medium text-muted">
          {t("landing.sampleData")}
        </span>
      </div>

      {/* The day the cards describe, announced when it changes. */}
      <p aria-live="polite" className="sr-only">
        {t(DAY_LONG_KEYS[dayIndex]!)}
      </p>

      <div className="mt-6 grid items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6">
        <article className="flex flex-col rounded-[var(--radius-panel)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]">
          <p className="text-[0.9375rem] font-semibold text-brand/70">
            {t("landing.nutrition")} · {t(DAY_LONG_KEYS[dayIndex]!)}
          </p>

          <div className="mt-4 flex items-baseline gap-2" data-testid="day-calories">
            <span className="text-[2rem] leading-none font-extrabold tracking-[-0.03em] text-ink tabular-nums">
              {formatNumber(locale, day.calories)}
            </span>
            <span className="text-base font-medium text-muted tabular-nums">
              / {formatNumber(locale, SAMPLE_TARGETS.calories)} kcal
            </span>
          </div>

          <div
            aria-hidden="true"
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-mist"
          >
            <div
              className="h-full rounded-full bg-[var(--aivo-chart-energy)] transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: fillOf(day.calories, SAMPLE_TARGETS.calories) }}
            />
          </div>

          <dl className="mt-7 space-y-4">
            {macros.map((macro) => (
              <div key={macro.key}>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">{t(macro.key)}</dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink tabular-nums">
                    {formatNumber(locale, macro.value)} /{" "}
                    {formatNumber(locale, macro.target)} g
                  </dd>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${
                      macro.key === "landing.protein"
                        ? "bg-[var(--aivo-chart-protein)]"
                        : macro.key === "landing.carbs"
                          ? "bg-[var(--aivo-chart-carbs)]"
                          : "bg-[var(--aivo-chart-fat)]"
                    }`}
                    style={{ width: fillOf(macro.value, macro.target) }}
                  />
                </div>
              </div>
            ))}
          </dl>
        </article>

        <div
          aria-hidden="true"
          className="flex items-center justify-center lg:flex-col"
        >
          <span className="h-px w-12 bg-line lg:h-12 lg:w-px" />
          <span className="my-2 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-canvas text-sm text-brand">
            &#8646;
          </span>
          <span className="h-px w-12 bg-line lg:h-12 lg:w-px" />
        </div>

        <article
          className="flex flex-col rounded-[var(--radius-panel)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]"
          data-testid="day-workout"
        >
          <p className="text-[0.9375rem] font-semibold text-brand/70">
            {t("landing.todaysWorkout")}
          </p>

          {day.workout ? (
            <>
              <h3 className="mt-4 text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em] text-ink">
                {t(day.workout.nameKey)}
              </h3>

              <dl className="mt-5 space-y-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">
                    {t("landing.exercises")}
                  </dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink tabular-nums">
                    {day.workout.exercises}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">
                    {t("landing.duration")}
                  </dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink tabular-nums">
                    {t("landing.minutes", { count: day.workout.minutes })}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">
                    {t("landing.intensity")}
                  </dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink">
                    {t(day.workout.intensityKey)}
                  </dd>
                </div>
              </dl>
            </>
          ) : (
            <>
              <h3 className="mt-4 text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em] text-ink">
                {t("landing.restDay")}
              </h3>
              <p className="mt-3 text-[0.9375rem] leading-[1.6] text-muted">
                {t("landing.restDayBody")}
              </p>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
