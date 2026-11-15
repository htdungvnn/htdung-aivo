"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type { DashboardResponse } from "@aivo/types";
import { formatNumber, formatWeight } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { DASHBOARD_PERIODS, getDashboard } from "./api";
import {
  actionKey,
  actionReasonKey,
  actionValues,
  briefKey,
  briefValues,
  periodKey,
} from "./view-model";
import { AivoBarChart } from "@/src/features/analysis/charts/aivo-bar-chart";
import { AivoLineChart } from "@/src/features/analysis/charts/aivo-line-chart";
import { AivoProgressChart } from "@/src/features/analysis/charts/aivo-progress-chart";
import { MissionsWidget } from "@/src/features/missions/missions-widget";

/**
 * The dashboard of the web app.
 *
 * The dashboard is a report of what the data shows. Every number comes from
 * the server, so the web app and the mobile app always show the same thing,
 * and a metric that could not be calculated is shown as missing instead of as
 * a zero.
 */
type LoadState = "loading" | "ready" | "error";

export function Dashboard() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [period, setPeriod] = useState<DashboardResponse["period"]>("30d");
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(
    (requestedPeriod: DashboardResponse["period"]) => {
      let active = true;

      // The previous period stays on the screen while the new one loads, so
      // the user never loses the context of what they were reading.
      setIsRefreshing(true);
      setErrorMessage(null);

      void getDashboard(requestedPeriod)
        .then((result) => {
          if (!active) {
            return;
          }

          setDashboard(result);
          setLoadState("ready");
        })
        .catch((caught) => {
          if (!active) {
            return;
          }

          setErrorMessage(failureMessage(caught, "dashboard.loadFailed"));
          setLoadState("error");
        })
        .finally(() => {
          if (!active) {
            return;
          }

          setIsRefreshing(false);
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
        <p className="text-sm text-muted">{t("dashboard.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" && !dashboard) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-ink">
            {t("dashboard.loadFailed")}
          </h1>
          {errorMessage !== t("dashboard.loadFailed") ? (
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

  if (!dashboard) {
    return null;
  }

  const { today, goal, body, activity, workout, nutrition, brief, insights } =
    dashboard;

  return (
    <div
      aria-busy={isRefreshing}
      className="min-h-screen bg-canvas px-6 py-10 text-ink"
      data-testid={isRefreshing ? "dashboard-busy" : undefined}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("dashboard.title")}
          </h1>

          <div
            aria-label={t("dashboard.title")}
            className="flex gap-1 rounded-full bg-mist p-1"
            role="group"
          >
            {DASHBOARD_PERIODS.map((candidate) => (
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

        {/*
          A failure that happens while the screen already shows a period is
          a notice, not a takeover: the user keeps the data they were reading
          and sees that it may be out of date.
        */}
        {loadState === "error" && errorMessage ? (
          <p
            className="rounded-[var(--radius-control)] border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
            data-testid="dashboard-error-notice"
            role="status"
          >
            {errorMessage}
          </p>
        ) : null}

        {/*
          The daily missions come first: the streak and the goal of the day
          are what the user opens the app for.
        */}
        <MissionsWidget />

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-today"
        >          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.today")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card
              label={t("dashboard.card.activity")}
              state={today.activity.state}
              testId="dashboard-card-activity"
              value={
                today.activity.steps === null
                  ? t("dashboard.missing")
                  : formatNumber(locale, today.activity.steps)
              }
            />
            <Card
              label={t("dashboard.card.calories")}
              state={today.calories.state}
              testId="dashboard-card-calories"
              value={
                today.calories.consumedCalories === null
                  ? t("dashboard.missing")
                  : `${formatNumber(locale, Math.round(today.calories.consumedCalories))} kcal`
              }
            />
            <Card
              label={t("dashboard.card.workout")}
              state={today.workout.state}
              testId="dashboard-card-workout"
              value={
                today.workout.minutes === null
                  ? t("dashboard.missing")
                  : `${formatNumber(locale, Math.round(today.workout.minutes))} ${t("dashboard.card.minutes")}`
              }
            />
            <Card
              label={t("dashboard.card.nutrition")}
              state={today.nutrition.state}
              testId="dashboard-card-nutrition"
              value={
                today.nutrition.progress === null
                  ? t("dashboard.missing")
                  : `${formatNumber(locale, Math.round(today.nutrition.progress * 100))}%`
              }
            />
          </dl>

          {today.activity.state !== "ready" ? (
            <p
              className="mt-5 text-sm leading-relaxed text-muted"
              data-testid="dashboard-steps-note"
            >
              {today.activity.stepsTracked
                ? t("dashboard.steps.insufficient")
                : t("dashboard.steps.notTracked", {
                    goal:
                      today.activity.stepGoal === null
                        ? "—"
                        : formatNumber(locale, today.activity.stepGoal),
                  })}
            </p>
          ) : null}
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-score"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.score.title")}
          </h2>

          <p className="mt-3 text-5xl font-extrabold tracking-[-0.04em] text-ink">
            {dashboard.score.score === null
              ? t("dashboard.missing")
              : formatNumber(locale, dashboard.score.score)}
          </p>

          <p className="mt-2 text-sm text-muted">{t("dashboard.score.hint")}</p>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-progress"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.progress")}
          </h2>

          <div className="mt-6 flex flex-col gap-6">
            <AivoProgressChart
              label={t("dashboard.goal.progress")}
              value={goal.progressPercent}
              valueLabel={
                goal.progressPercent === null
                  ? t("dashboard.missing")
                  : `${formatNumber(locale, Math.round(goal.progressPercent * 100))}%`
              }
            />
            <AivoProgressChart
              label={t("dashboard.body.title")}
              value={
                body.currentValue === null || goal.targetWeightKg === null
                  ? null
                  : goal.progressPercent
              }
              valueLabel={
                body.currentValue === null
                  ? t("dashboard.missing")
                  : `${formatWeight(locale, body.currentValue)} ${body.unit}`
              }
            />
          </div>

          <div className="mt-7">
            {body.series.points.length === 0 ? (
              <p
                className="text-[1.0625rem] leading-relaxed text-muted"
                data-testid="dashboard-chart-empty"
              >
                {t("dashboard.empty")}
              </p>
            ) : (
              <AivoLineChart
                label={t("dashboard.body.title")}
                series={[body.series, body.movingAverageSeries]}
                target={goal.targetWeightKg}
              />
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-activity"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.activity")}
          </h2>

          <div className="mt-7">
            {activity.sessionsSeries.points.length === 0 ? (
              <p className="text-[1.0625rem] leading-relaxed text-muted">
                {t("dashboard.empty")}
              </p>
            ) : (
              <AivoBarChart
                label={t("dashboard.activity.title")}
                series={[activity.sessionsSeries]}
              />
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-workout"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.workout")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("dashboard.card.sessions")}
              value={formatNumber(locale, workout.sessionsThisWeek)}
            />
            <Metric
              label={t("dashboard.workout.minutesThisWeek")}
              value={formatNumber(locale, Math.round(workout.minutesThisWeek))}
            />
            <Metric
              label={t("dashboard.workout.planned")}
              value={
                workout.plannedSessionsThisWeek === null
                  ? t("dashboard.missing")
                  : formatNumber(locale, workout.plannedSessionsThisWeek)
              }
            />
            <Metric
              label={t("dashboard.goal.progress")}
              value={
                workout.completionRate === null
                  ? t("dashboard.missing")
                  : `${formatNumber(locale, Math.round(workout.completionRate * 100))}%`
              }
            />
          </dl>

          <div className="mt-7">
            {workout.frequencySeries.points.length === 0 ? (
              <p className="text-[1.0625rem] leading-relaxed text-muted">
                {t("dashboard.empty")}
              </p>
            ) : (
              <AivoBarChart
                label={t("dashboard.workout.title")}
                series={[workout.frequencySeries]}
              />
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-nutrition"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.nutrition")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {nutrition.macros.map((macro) => (
              <Metric
                key={macro.id}
                label={t(
                  macro.id === "protein"
                    ? "dashboard.card.protein"
                    : macro.id === "carbohydrates"
                      ? "dashboard.card.carbohydrates"
                      : "dashboard.card.fat",
                )}
                value={
                  macro.consumed === null
                    ? t("dashboard.missing")
                    : `${formatNumber(locale, Math.round(macro.consumed))} g`
                }
              />
            ))}
            <Metric
              label={t("dashboard.nutrition.adherence")}
              value={
                nutrition.calorieAdherence === null
                  ? t("dashboard.missing")
                  : `${formatNumber(locale, Math.round(nutrition.calorieAdherence * 100))}%`
              }
            />
          </dl>

          <div className="mt-7">
            {nutrition.caloriesSeries.points.length === 0 ? (
              <p className="text-[1.0625rem] leading-relaxed text-muted">
                {t("dashboard.empty")}
              </p>
            ) : (
              <AivoLineChart
                label={t("dashboard.nutrition.title")}
                series={[nutrition.caloriesSeries]}
                target={nutrition.calorieTarget}
              />
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-brief"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.brief")}
          </h2>

          <ul className="mt-4 flex flex-col gap-3">
            {brief.map((item, index) => (
              <li
                className="text-[1.0625rem] leading-relaxed text-ink"
                data-testid="dashboard-brief-item"
                key={`${item.kind}-${index}`}
              >
                {t(briefKey(item.kind), briefValues(item.values))}
              </li>
            ))}
          </ul>
        </section>

        <section data-testid="dashboard-insights">
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.insights")}
          </h2>

          {insights.length === 0 ? (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              {t("dashboard.insights.empty")}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {insights.map((insight) => (
                <li
                  className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
                  data-testid="dashboard-insight"
                  key={insight.id}
                >
                  <p className="text-[1.0625rem] font-semibold text-ink">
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

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="dashboard-recommendations"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("dashboard.section.recommendations")}
          </h2>

          <ul className="mt-5 flex flex-col gap-4">
            {dashboard.recommendations.map((action) => (
              <li
                className="flex flex-col gap-2 border-b border-line pb-4 last:border-0 last:pb-0"
                data-testid="dashboard-recommendation"
                key={action.id}
              >
                <p className="text-[1.0625rem] font-semibold text-ink">
                  {t(actionKey(action.kind), actionValues(action.values))}
                </p>
                <p className="text-sm leading-relaxed text-muted">
                  {t(actionReasonKey(action.kind), actionValues(action.values))}
                </p>
                <Link
                  className="mt-1 w-fit rounded-full bg-brand-surface px-5 py-2.5 text-sm font-semibold text-white"
                  href={routeOf(action.route)}
                >
                  {t("dashboard.action.open")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/**
 * The path of a feature of the app.
 *
 * The features live under the destination that owns them, so a link from the
 * dashboard always lands inside the navigation of the app.
 */
function routeOf(route: "coach" | "nutrition" | "analysis"): string {
  switch (route) {
    case "coach":
      return "/coach";
    case "nutrition":
      return "/plan/nutrition";
    default:
      return "/progress";
  }
}

/**
 * One card of the day.
 *
 * The card shows the state of its widget: a card without data says so, so
 * the screen never shows a zero that reads like a measurement.
 */
function Card({
  label,
  value,
  state,
  testId,
}: {
  label: string;
  value: string;
  state: string;
  testId: string;
}) {
  return (
    <div
      className="rounded-[var(--radius-card)] bg-mist px-4 py-3"
      data-state={state}
      data-testid={testId}
    >
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}

/**
 * One metric of the dashboard.
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}
