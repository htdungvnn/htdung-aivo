"use client";

import { useCallback, useEffect, useState } from "react";

import type { AnalysisOverview, AnalysisPeriod } from "@aivo/types";
import { formatWeight, formatWeightChange } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ANALYSIS_PERIODS, getAnalysisOverview } from "./api";
import {
  goalKey,
  insightTypeKey,
  periodKey,
  recoveryKey,
  trendKey,
} from "./keys";
import { AivoBarChart } from "./charts/aivo-bar-chart";
import { AivoLineChart } from "./charts/aivo-line-chart";
import { AivoProgressChart } from "./charts/aivo-progress-chart";

/**
 * The analysis dashboard.
 *
 * The dashboard is a report of what the data shows. Every number comes from
 * the server, so the web and the mobile app always show the same thing, and
 * a metric that could not be calculated is shown as missing instead of as a
 * zero.
 */
type LoadState = "loading" | "ready" | "error";

export function AnalysisDashboard() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [period, setPeriod] = useState<AnalysisPeriod>("30d");
  const [overview, setOverview] = useState<AnalysisOverview | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(
    (requestedPeriod: AnalysisPeriod) => {
      let active = true;

      setLoadState("loading");

      void getAnalysisOverview(requestedPeriod)
        .then((result) => {
          if (!active) {
            return;
          }

          setOverview(result);
          setLoadState("ready");
        })
        .catch((caught) => {
          if (!active) {
            return;
          }

          setErrorMessage(failureMessage(caught, "analysis.loadFailed"));
          setLoadState("error");
        });

      return () => {
        active = false;
      };
    },
    [failureMessage],
  );

  useEffect(() => load(period), [load, period]);

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("analysis.loading")}</p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-ink">
            {t("analysis.loadFailed")}
          </h1>
          {errorMessage !== t("analysis.loadFailed") ? (
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
              {errorMessage}
            </p>
          ) : null}
          <button
            className="mt-8 rounded-full bg-brand-surface px-7 py-4 text-base font-semibold text-white"
            onClick={() => load(period)}
            type="button"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      </div>
    );
  }

  if (!overview) {
    return null;
  }

  const { body, goal, nutrition, workout, movement, recovery, insights } =
    overview;

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("analysis.title")}
          </h1>

          <div
            aria-label={t("analysis.title")}
            className="flex gap-1 rounded-full bg-mist p-1"
            role="group"
          >
            {ANALYSIS_PERIODS.map((candidate) => (
              <button
                aria-pressed={candidate === period}
                className={
                  candidate === period
                    ? "rounded-full bg-brand-surface px-4 py-2 text-sm font-semibold text-white"
                    : "rounded-full px-4 py-2 text-sm font-semibold text-muted"
                }
                key={candidate}
                onClick={() => setPeriod(candidate)}
                type="button"
              >
                {t(periodKey(candidate))}
              </button>
            ))}
          </div>
        </header>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="analysis-body"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("analysis.section.body")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("analysis.metric.weight")}
              value={
                body.currentWeightKg === null
                  ? t("analysis.missing")
                  : `${formatWeight(locale, body.currentWeightKg)} kg`
              }
            />
            <Metric
              label={t("analysis.metric.weightChange")}
              value={
                body.weightChangeKg === null
                  ? t("analysis.missing")
                  : `${formatWeightChange(locale, body.weightChangeKg)} kg`
              }
            />
            <Metric
              label={t("analysis.metric.bmi")}
              value={
                body.bmi === null
                  ? t("analysis.missing")
                  : formatWeight(locale, body.bmi)
              }
            />
            <Metric
              label={t("analysis.metric.movingAverage")}
              value={
                body.weightMovingAverageKg === null
                  ? t("analysis.missing")
                  : `${formatWeight(locale, body.weightMovingAverageKg)} kg`
              }
            />
          </dl>

          <div className="mt-7">
            {body.weightSeries.points.length === 0 ? (
              <p
                className="text-[1.0625rem] leading-relaxed text-muted"
                data-testid="analysis-chart-empty"
              >
                {t("analysis.chart.empty")}
              </p>
            ) : (
              <AivoLineChart
                label={t("analysis.chart.summary", {
                  label: t("analysis.chart.weightTitle"),
                  from: overview.from,
                  to: overview.to,
                })}
                series={[body.weightSeries, body.weightMovingAverageSeries]}
                target={body.targetWeightKg}
              />
            )}
          </div>

          <p className="mt-4 text-sm text-muted">
            {t(trendKey(body.weightTrend.direction))} ·{" "}
            {t("analysis.metric.confidence")}: {body.confidence}
          </p>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="analysis-goal"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("analysis.section.goal")}
          </h2>

          <div className="mt-6">
            <AivoProgressChart
              label={t(goalKey(goal.type))}
              value={goal.progressPercent}
              valueLabel={
                goal.progressPercent === null
                  ? t("analysis.missing")
                  : `${Math.round(goal.progressPercent * 100)}%`
              }
            />
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="analysis-nutrition"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("analysis.section.nutrition")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("analysis.metric.averageCalories")}
              value={
                nutrition.averageCalories === null
                  ? t("analysis.missing")
                  : `${Math.round(nutrition.averageCalories)} kcal`
              }
            />
            <Metric
              label={t("analysis.metric.calorieAdherence")}
              value={
                nutrition.calorieAdherence === null
                  ? t("analysis.missing")
                  : `${Math.round(nutrition.calorieAdherence * 100)}%`
              }
            />
            <Metric
              label={t("analysis.metric.proteinAdherence")}
              value={
                nutrition.proteinAdherence === null
                  ? t("analysis.missing")
                  : `${Math.round(nutrition.proteinAdherence * 100)}%`
              }
            />
            <Metric
              label={t("analysis.metric.completeness")}
              value={`${nutrition.trackedDays}/${nutrition.expectedDays}`}
            />
          </dl>

          <div className="mt-7">
            {nutrition.caloriesSeries.points.length === 0 ? (
              <p className="text-[1.0625rem] leading-relaxed text-muted">
                {t("analysis.chart.empty")}
              </p>
            ) : (
              <AivoLineChart
                label={t("analysis.chart.summary", {
                  label: t("analysis.chart.caloriesTitle"),
                  from: overview.from,
                  to: overview.to,
                })}
                series={[nutrition.caloriesSeries]}
                target={nutrition.targetCalories}
              />
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="analysis-workout"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("analysis.section.workout")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("analysis.metric.sessions")}
              value={`${workout.completedSessions}`}
            />
            <Metric
              label={t("analysis.metric.completion")}
              value={
                workout.completionRate === null
                  ? t("analysis.missing")
                  : `${Math.round(workout.completionRate * 100)}%`
              }
            />
            <Metric
              label={t("analysis.metric.duration")}
              value={`${Math.round(workout.durationMinutes)} min`}
            />
            <Metric
              label={t("analysis.metric.trainingLoad")}
              value={`${Math.round(workout.sessionLoad)}`}
            />
          </dl>

          <div className="mt-7">
            {workout.weeklyFrequencySeries.points.length === 0 ? (
              <p className="text-[1.0625rem] leading-relaxed text-muted">
                {t("analysis.chart.empty")}
              </p>
            ) : (
              <AivoBarChart
                label={t("analysis.chart.summary", {
                  label: t("analysis.chart.sessionsTitle"),
                  from: overview.from,
                  to: overview.to,
                })}
                series={[workout.weeklyFrequencySeries]}
              />
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="analysis-movement"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("analysis.section.movement")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("analysis.metric.quality")}
              value={
                movement.quality === null
                  ? t("analysis.missing")
                  : `${Math.round(movement.quality)}`
              }
            />
            <Metric
              label={t("analysis.metric.validRepRate")}
              value={
                movement.validRepRate === null
                  ? t("analysis.missing")
                  : `${Math.round(movement.validRepRate * 100)}%`
              }
            />
            <Metric
              label={t("analysis.metric.sessions")}
              value={`${movement.detectedReps}`}
            />
            <Metric
              label={t("analysis.metric.confidence")}
              value={movement.confidence}
            />
          </dl>

          <div className="mt-7">
            {movement.qualitySeries.points.length === 0 ? (
              <p className="text-[1.0625rem] leading-relaxed text-muted">
                {t("analysis.chart.empty")}
              </p>
            ) : (
              <AivoLineChart
                label={t("analysis.chart.summary", {
                  label: t("analysis.chart.qualityTitle"),
                  from: overview.from,
                  to: overview.to,
                })}
                series={[movement.qualitySeries]}
              />
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="analysis-recovery"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("analysis.section.recovery")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("analysis.metric.recoveryState")}
              value={t(recoveryKey(recovery.state))}
            />
            <Metric
              label={t("analysis.metric.confidence")}
              value={recovery.confidence}
            />
            <Metric
              label={t("analysis.metric.duration")}
              value={`${recovery.muscles.length}`}
            />
            <Metric
              label={t("analysis.metric.completeness")}
              value={`${recovery.timeline.length}`}
            />
          </dl>
        </section>

        <section data-testid="analysis-insights">
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("analysis.section.insights")}
          </h2>

          {insights.length === 0 ? (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              {t("analysis.insights.empty")}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {insights.map((insight) => (
                <li
                  className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
                  data-testid="analysis-insight"
                  key={insight.id}
                >
                  <p className="text-xs font-semibold tracking-wide text-brand/70">
                    {t(insightTypeKey(insight.type))}
                  </p>
                  <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
                    {insight.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {insight.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * One metric of the analysis.
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}