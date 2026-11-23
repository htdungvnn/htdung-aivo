"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { formatNumber, formatWeight, formatWeightChange } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { GlassCard } from "./landing-primitives";
import {
  SAMPLE_CALORIE_TARGET,
  SAMPLE_CONSISTENCY_PERCENT,
  SAMPLE_DAYS_ON_TARGET,
  SAMPLE_HABITS,
  SAMPLE_PERIODS,
  SAMPLE_SESSIONS,
  SAMPLE_TRAINING_MINUTES,
  SAMPLE_WEEK,
  SAMPLE_WEIGHT,
} from "./demo-data";
import { SampleChart, type SamplePoint } from "./sample-chart";

/** The four signals the explorer shows. */
const SIGNALS = ["body", "nutrition", "training", "habits"] as const;
type Signal = (typeof SIGNALS)[number];

const SIGNAL_LABEL = {
  body: "landing.body",
  nutrition: "landing.nutrition",
  training: "landing.training",
  habits: "landing.habits",
} as const;

const SIGNAL_ICON = {
  body: "🏃",
  nutrition: "🥗",
  training: "🏋",
  habits: "🌱",
} as const;

const DAY_KEYS = [
  "landing.day.0",
  "landing.day.1",
  "landing.day.2",
  "landing.day.3",
  "landing.day.4",
  "landing.day.5",
  "landing.day.6",
] as const;

/**
 * The progress explorer of the landing page.
 *
 * The visitor reads the four signals AIVO follows (the body, the nutrition,
 * the training and the habits) on a sample of twelve weeks. The tabs follow
 * the tab pattern of WAI-ARIA: one Tab stop for the list, the arrow keys, Home
 * and End to move, and the panel named by its tab. Without JavaScript the
 * first panel is already rendered, so the section still tells its story.
 */
export function ProgressExplorer() {
  const { t } = useLocale();
  const [signal, setSignal] = useState<Signal>("body");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (index: number) => {
    const next = SIGNALS[index];

    if (next) {
      setSignal(next);
      tabRefs.current[index]?.focus();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = SIGNALS.length - 1;
    const next =
      event.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;

    if (next !== null) {
      event.preventDefault();
      select(next);
    }
  };

  return (
    <GlassCard className="border-forest-700 p-6 shadow-2xl sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-forest-700/70 pb-6">
        <div
          aria-label={t("landing.explorerLabel")}
          className="flex items-center gap-2 overflow-x-auto"
          role="tablist"
        >
          {SIGNALS.map((candidate, index) => {
            const selected = candidate === signal;

            return (
              <button
                aria-controls={`explorer-panel-${candidate}`}
                aria-selected={selected}
                className={`flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400 ${
                  selected
                    ? "bg-mint-500 text-forest-900 shadow"
                    : "bg-forest-800 text-slate-300 hover:bg-forest-700"
                }`}
                id={`explorer-tab-${candidate}`}
                key={candidate}
                onClick={() => setSignal(candidate)}
                onKeyDown={(event) => onKeyDown(event, index)}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                role="tab"
                tabIndex={selected ? 0 : -1}
                type="button"
              >
                <span aria-hidden="true">{SIGNAL_ICON[candidate]}</span>
                {t(SIGNAL_LABEL[candidate])}
              </button>
            );
          })}
        </div>

        <span className="rounded-full border border-forest-700 bg-forest-800/80 px-3 py-1 text-xs font-medium text-slate-400">
          {t("landing.sampleData")}
        </span>
      </div>

      <div
        aria-labelledby={`explorer-tab-${signal}`}
        className="mt-6"
        data-testid={`explorer-panel-${signal}`}
        id={`explorer-panel-${signal}`}
        role="tabpanel"
      >
        {signal === "body" ? <BodyPanel /> : null}
        {signal === "nutrition" ? <NutritionPanel /> : null}
        {signal === "training" ? <TrainingPanel /> : null}
        {signal === "habits" ? <HabitsPanel /> : null}
      </div>
    </GlassCard>
  );
}

/**
 * The weight of the sample, with the period the visitor chooses.
 */
function BodyPanel() {
  const { locale, t } = useLocale();
  const [weeks, setWeeks] = useState<(typeof SAMPLE_PERIODS)[number]["weeks"]>(12);
  const period = SAMPLE_PERIODS.find((candidate) => candidate.weeks === weeks)!;

  // The last weeks of the sample, in the order they happened.
  const offset = SAMPLE_WEIGHT.length - weeks;
  const points: SamplePoint[] = SAMPLE_WEIGHT.slice(offset).map((value, index) => {
    const week = offset + index + 1;
    const valueText = `${formatWeight(locale, value)} kg`;

    return {
      id: `week-${week}`,
      axisLabel: String(week),
      value,
      valueText,
      accessibleName: t("landing.weekPoint", { week, value: valueText }),
    };
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-lg font-bold tracking-[-0.02em] text-white">
            {t("landing.weightInKg")}{" "}
            <span className="font-medium text-slate-400">
              {t("landing.weightInKgUnit")}
            </span>
          </p>
          <p
            className="mt-1 flex items-baseline gap-2"
            data-testid="explorer-change"
          >
            <span className="text-[2rem] leading-none font-extrabold tracking-[-0.03em] text-mint-400 tabular-nums">
              {formatWeightChange(locale, period.changeKg)} kg
            </span>
            <span className="text-[0.9375rem] text-slate-400">
              {t("landing.changeOver", { weeks })}
            </span>
          </p>
        </div>

        <div
          aria-label={t("landing.periodLabel")}
          className="flex gap-1 rounded-[var(--radius-control)] border border-forest-700 bg-forest-800/80 p-1"
          role="group"
        >
          {SAMPLE_PERIODS.map((candidate) => (
            <button
              aria-pressed={candidate.weeks === weeks}
              className={`min-h-9 rounded-[var(--radius-control)] px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400 ${
                candidate.weeks === weeks
                  ? "border border-mint-500/40 bg-mint-500/20 text-mint-400"
                  : "text-slate-400 hover:text-white"
              }`}
              key={candidate.weeks}
              onClick={() => setWeeks(candidate.weeks)}
              type="button"
            >
              {t("landing.weeks", { count: candidate.weeks })}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <SampleChart
          color="#10b981"
          kind="line"
          label={t("landing.weightInKg")}
          max={79}
          min={71}
          points={points}
          ticks={[72, 74, 76, 78].map((value) => ({
            value,
            label: String(value),
          }))}
        />
      </div>
    </div>
  );
}

/**
 * The calories of the sample week against the target of the day.
 */
function NutritionPanel() {
  const { locale, t } = useLocale();

  const points: SamplePoint[] = SAMPLE_WEEK.map((day, index) => {
    const name = t(DAY_KEYS[index]!);
    const valueText = `${formatNumber(locale, day.calories)} kcal`;

    return {
      id: `day-${index}`,
      axisLabel: name,
      value: day.calories,
      valueText,
      accessibleName: t("landing.dayPoint", { day: name, value: valueText }),
    };
  });

  return (
    <div>
      <p className="text-lg font-bold tracking-[-0.02em] text-white">
        {t("landing.caloriesPerDay")}
      </p>
      <p className="mt-1 text-[0.9375rem] text-slate-400" data-testid="explorer-change">
        {t("landing.daysOnTarget", { days: SAMPLE_DAYS_ON_TARGET })}
      </p>

      <div className="mt-6">
        <SampleChart
          color="#10b981"
          kind="bar"
          label={t("landing.caloriesPerDay")}
          max={2400}
          min={0}
          points={points}
          target={{
            value: SAMPLE_CALORIE_TARGET,
            label: t("landing.caloriesTarget", {
              value: formatNumber(locale, SAMPLE_CALORIE_TARGET),
            }),
          }}
          ticks={[0, 800, 1600, 2400].map((value) => ({
            value,
            label: formatNumber(locale, value),
          }))}
        />
      </div>
    </div>
  );
}

/**
 * The minutes of training of every week of the sample.
 */
function TrainingPanel() {
  const { locale, t } = useLocale();

  const points: SamplePoint[] = SAMPLE_TRAINING_MINUTES.map((minutes, index) => {
    const week = index + 1;
    const valueText = t("landing.minutes", { count: minutes });

    return {
      id: `week-${week}`,
      axisLabel: String(week),
      value: minutes,
      valueText,
      accessibleName: t("landing.weekPoint", { week, value: valueText }),
    };
  });

  return (
    <div>
      <p className="text-lg font-bold tracking-[-0.02em] text-white">
        {t("landing.minutesPerWeek")}
      </p>
      <p className="mt-1 text-[0.9375rem] text-slate-400" data-testid="explorer-change">
        {t("landing.sessionsOver", { count: SAMPLE_SESSIONS })}
      </p>

      <div className="mt-6">
        <SampleChart
          color="#10b981"
          kind="bar"
          label={t("landing.minutesPerWeek")}
          max={240}
          min={0}
          points={points}
          ticks={[0, 60, 120, 180, 240].map((value) => ({
            value,
            label: formatNumber(locale, value),
          }))}
        />
      </div>
    </div>
  );
}

/**
 * The days of the sample the goals of the day were reached.
 *
 * A grid of twelve weeks by seven days. A day done is filled and a day missed
 * is an outline, so the grid never relies on the color alone. The grid is
 * one image for a screen reader, named with the consistency of the period;
 * each cell names its day in a tooltip for a pointer.
 */
function HabitsPanel() {
  const { t } = useLocale();

  return (
    <div>
      <p className="text-lg font-bold tracking-[-0.02em] text-white">
        {t("landing.habitsTitle")}
      </p>
      <p className="mt-1 text-[0.9375rem] text-slate-400" data-testid="explorer-change">
        {t("landing.consistencyOf", { percent: SAMPLE_CONSISTENCY_PERCENT })}
      </p>

      <div className="mt-6 overflow-x-auto">
        <div
          aria-label={t("landing.consistencyOf", {
            percent: SAMPLE_CONSISTENCY_PERCENT,
          })}
          className="inline-grid grid-flow-col grid-rows-[auto_repeat(7,minmax(0,1fr))] gap-1.5"
          role="img"
        >
          <span aria-hidden="true" />
          {DAY_KEYS.map((key) => (
            <span
              aria-hidden="true"
              className="pr-2 text-right text-[0.75rem] leading-6 text-slate-400"
              key={key}
            >
              {t(key)}
            </span>
          ))}

          {SAMPLE_HABITS.map((week, weekIndex) => [
            <span
              aria-hidden="true"
              className="text-center text-[0.75rem] text-slate-400"
              key={`label-${weekIndex}`}
            >
              {weekIndex + 1}
            </span>,
            ...[...week].map((done, dayIndex) => (
              <span
                aria-hidden="true"
                className={`h-6 w-6 rounded-[6px] ${
                  done === "1"
                    ? "bg-mint-500"
                    : "border-2 border-forest-600 bg-transparent"
                }`}
                key={`${weekIndex}-${dayIndex}`}
                title={t(done === "1" ? "landing.habitDone" : "landing.habitMissed", {
                  week: weekIndex + 1,
                  day: t(DAY_KEYS[dayIndex]!),
                })}
              />
            )),
          ])}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-5 text-[0.8125rem] text-slate-400">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-[4px] bg-mint-500"
          />
          {t("landing.legendDone")}
        </span>
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-[4px] border-2 border-forest-600"
          />
          {t("landing.legendMissed")}
        </span>
        <span className="ml-auto">{t("landing.weekAxis")} 1–12</span>
      </div>
    </div>
  );
}
