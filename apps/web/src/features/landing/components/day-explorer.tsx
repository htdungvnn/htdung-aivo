"use client";

import { useState } from "react";

import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { GlassCard } from "./landing-primitives";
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
    { key: "landing.protein", value: day.protein, target: SAMPLE_TARGETS.protein, color: "#34d399" },
    { key: "landing.carbs", value: day.carbs, target: SAMPLE_TARGETS.carbs, color: "#2dd4bf" },
    { key: "landing.fat", value: day.fat, target: SAMPLE_TARGETS.fat, color: "#059669" },
  ] as const;

  return (
    <div>
      {/* The heading of the showcase and the days of the week. */}
      <div className="mb-8 flex flex-col justify-between gap-6 border-t border-forest-800 pt-4 md:flex-row md:items-end">
        <div>
          <span className="mb-1 block text-xs font-bold tracking-wider text-mint-400 uppercase">
            {t("landing.syncExperience")}
          </span>
          <h3 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            {t("landing.nutritionTrainingHeading")}
          </h3>
        </div>

        <div
          aria-label={t("landing.pickDay")}
          className="inline-flex flex-wrap gap-1 rounded-full border border-forest-700 bg-forest-800 p-1 text-xs font-bold"
          role="group"
        >
          {DAY_KEYS.map((key, index) => (
            <button
              aria-pressed={index === dayIndex}
              className={`min-h-9 rounded-full px-3.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400 ${
                index === dayIndex
                  ? "bg-mint-500 font-extrabold text-forest-900 shadow"
                  : "text-slate-400 hover:text-white"
              }`}
              key={key}
              onClick={() => setDayIndex(index)}
              type="button"
            >
              {t(key)}
            </button>
          ))}
        </div>
      </div>

      {/* The day the cards describe, announced when it changes. */}
      <p aria-live="polite" className="sr-only">
        {t(DAY_LONG_KEYS[dayIndex]!)}
      </p>

      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* What was eaten. */}
        <GlassCard className="flex flex-col justify-between border-forest-700 p-6 lg:col-span-7 sm:p-7">
          <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            <div className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] bg-forest-800 sm:col-span-5 sm:aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={t("landing.showcaseWorkoutAlt")}
                className="h-full w-full object-cover"
                src="/landing/showcase-workout.jpg"
              />
              <span className="absolute bottom-2 left-2 rounded bg-forest-900/80 px-2 py-0.5 text-[0.625rem] text-slate-300">
                {t("landing.showcaseMorningSlot")}
              </span>
            </div>

            <div className="space-y-4 sm:col-span-7">
              <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-mint-400 uppercase">
                <span aria-hidden="true">🥗</span>
                {t("landing.showcaseNutritionTitle")}
              </p>

              <div>
                <p className="flex items-baseline gap-2">
                  <span
                    className="text-3xl font-extrabold text-white tabular-nums"
                    data-testid="day-calories"
                  >
                    {formatNumber(locale, day.calories)}
                  </span>
                  <span className="text-sm text-slate-400 tabular-nums">
                    / {formatNumber(locale, SAMPLE_TARGETS.calories)} kcal
                  </span>
                </p>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-forest-800">
                  <div
                    className="h-full rounded-full bg-mint-500"
                    style={{ width: fillOf(day.calories, SAMPLE_TARGETS.calories) }}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 text-xs">
                {macros.map((macro) => (
                  <div key={macro.key}>
                    <div className="mb-1 flex justify-between text-slate-300">
                      <span>{t(macro.key)}</span>
                      <span className="font-bold text-white tabular-nums">
                        {formatNumber(locale, macro.value)} g (
                        {Math.round((macro.value / macro.target) * 100)}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-forest-800">
                      <div
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: macro.color,
                          width: fillOf(macro.value, macro.target),
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>

        {/* What was trained. */}
        <GlassCard
          className="flex flex-col justify-between border-forest-700 p-6 lg:col-span-5 sm:p-7"
          testId="day-workout"
        >
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-mint-400">
                <span aria-hidden="true">🏋</span>
                {t("landing.todaysWorkout")}
              </span>
              <span className="rounded-full border border-mint-500/30 bg-mint-500/10 px-2.5 py-1 text-xs font-medium text-mint-400">
                {t("landing.today")}
              </span>
            </div>

            {day.workout ? (
              <div className="my-4 flex items-center gap-5">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-card)] border border-forest-600 bg-forest-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={t("landing.showcaseExerciseAlt")}
                    className="h-full w-full object-cover"
                    src="/landing/showcase-exercise.jpg"
                  />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {t(day.workout.nameKey)}
                  </h3>
                  <div className="mt-2 flex items-center gap-4 text-xs text-slate-300">
                    <span className="flex items-center gap-1">
                      <span aria-hidden="true">⏱</span>{" "}
                      {t("landing.minutes", { count: day.workout.minutes })}
                    </span>
                    <span className="flex items-center gap-1">
                      <span aria-hidden="true">📋</span>{" "}
                      {t("landing.exercises")}: {day.workout.exercises}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="my-4">
                <h3 className="text-xl font-bold text-white">
                  {t("landing.restDay")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {t("landing.restDayBody")}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-forest-700/60 pt-4 text-xs text-slate-400">
            <span>{t("landing.showcaseSyncNote")}</span>
            <span className="cursor-pointer font-semibold text-mint-400 hover:underline">
              {t("landing.showcaseDetail")}
            </span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
