"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type {
  ChartSeries,
  DashboardBodyMetric,
  DashboardResponse,
  DashboardScoreComponentId,
} from "@aivo/types";
import type { ChartColorRole } from "@aivo/theme";
import { copyText, formatNumber, type TranslationKey } from "@aivo/i18n";
import { Card, ErrorState, Panel } from "@aivo/ui";

import { TrialChip } from "@/src/features/billing/trial-chip";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { DASHBOARD_PERIODS, getDashboard } from "./api";
import { BodyMetricSwitch } from "./components/body-metric-switch";
import { NextActionCard } from "./components/next-action-card";
import { briefKey, briefValues, periodKey } from "./view-model";
import { AivoBarChart } from "@/src/features/analysis/charts/aivo-bar-chart";
import { AivoLineChart } from "@/src/features/analysis/charts/aivo-line-chart";
import { AivoMeter } from "@/src/features/analysis/charts/aivo-meter";
import { AivoProgressChart } from "@/src/features/analysis/charts/aivo-progress-chart";
import { AivoRing } from "@/src/features/analysis/charts/aivo-ring";
import { CHART_COLORS } from "@/src/features/analysis/charts/chart-data";
import { MissionsWidget } from "@/src/features/missions/missions-widget";

/**
 * The two views of the Home page: the day itself, and the history of the
 * period (a week by default).
 */
export type DashboardView = "today" | "history";

/**
 * The dashboard of the web app.
 *
 * The dashboard is a report of what the data shows. Every number comes from
 * the server, so the web app and the mobile app always show the same thing,
 * and a metric that could not be calculated is shown as missing instead of as
 * a zero.
 *
 * The content follows the Mobile dashboard: "Hôm nay" holds the missions,
 * the rings of the day, the score and the brief; "Lịch sử theo tuần" holds
 * the goal, the charts and the insights.
 */
type LoadState = "loading" | "ready" | "error";

export function Dashboard({ view = "today" }: { view?: DashboardView } = {}) {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [period, setPeriod] = useState<DashboardResponse["period"]>("7d");
  const [bodyMetric, setBodyMetric] = useState<DashboardBodyMetric>("weight");
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(
    (
      requestedPeriod: DashboardResponse["period"],
      requestedBodyMetric: DashboardBodyMetric,
    ) => {
      let active = true;

      // The previous period stays on the screen while the new one loads, so
      // the user never loses the context of what they were reading.
      setIsRefreshing(true);
      setErrorMessage(null);

      void getDashboard(requestedPeriod, requestedBodyMetric)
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

  useEffect(() => load(period, bodyMetric), [load, period, bodyMetric]);

  const number = (value: number): string => formatNumber(locale, value);

  /**
   * The sentence a screen reader announces for a ring or a meter row. A
   * missing progress is said as missing, never as zero percent.
   */
  const progressLabel = (label: string, progress: number | null): string =>
    progress === null
      ? `${label}: ${t("dashboard.missing")}`
      : t("dashboard.chart.progressLabel", {
          label,
          percent: number(Math.round(progress * 100)),
        });

  if (loadState === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("dashboard.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" && !dashboard) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            title={t("dashboard.loadFailed")}
            description={
              errorMessage && errorMessage !== t("dashboard.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => load(period, bodyMetric)}
            retryLabel={t("common.tryAgain")}
          />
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
      className="bg-canvas px-6 pb-10 text-ink"
      data-testid={isRefreshing ? "dashboard-busy" : undefined}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        {/*
          The period only shapes the history: the rings of today read the day
          itself, so the choice of the period lives in the history tab.
        */}
        {view === "history" ? (
          <div
            aria-label={t("dashboard.view.history")}
            className="flex w-fit flex-wrap gap-1 rounded-full bg-mist p-1"
            role="group"
          >
            {DASHBOARD_PERIODS.map((candidate) => (
              <button
                aria-pressed={candidate === period}
                className={
                  candidate === period
                    ? "min-h-11 rounded-full bg-brand-surface px-4 text-sm font-semibold text-white"
                    : "min-h-11 rounded-full px-4 text-sm font-semibold text-muted"
                }
                key={candidate}
                onClick={() => setPeriod(candidate)}
                type="button"
              >
                {t(periodKey(candidate))}
              </button>
            ))}
          </div>
        ) : null}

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

        {view === "today" ? (
          <>
            <TrialChip />

            {/*
              The next action comes first: it is the answer to the question
              the user opened the app for, so it must not be pushed down by
              the report of the day.
            */}
            <NextActionCard action={dashboard.nextAction} />

            {/*
              The daily missions come first: the streak and the goal of the
              day are what the user opens the app for.
            */}
            <MissionsWidget />

            <Panel
              data-testid="dashboard-today"
              title={t("dashboard.section.today")}
            >
              {/*
                The day against its targets, as three rings: what was eaten,
                how well the macros match and how long the user trained. The
                nutrition ring takes the place of the steps, which AIVO has
                no source for.
              */}
              <div
                className="mt-6 grid grid-cols-3 justify-items-center gap-4"
                data-testid="dashboard-today-rings"
              >
                <AivoRing
                  accessibilityLabel={progressLabel(
                    t("dashboard.card.calories"),
                    today.calories.progress,
                  )}
                  caption={
                    today.calories.calorieTarget === null
                      ? undefined
                      : t("dashboard.chart.ofTarget", {
                          target: `${number(Math.round(today.calories.calorieTarget))} kcal`,
                        })
                  }
                  color={CHART_COLORS.energy}
                  label={t("dashboard.card.calories")}
                  progress={today.calories.progress}
                  testId="dashboard-ring-calories"
                  value={
                    today.calories.consumedCalories === null
                      ? "—"
                      : number(Math.round(today.calories.consumedCalories))
                  }
                />
                <AivoRing
                  accessibilityLabel={progressLabel(
                    t("dashboard.card.nutrition"),
                    today.nutrition.progress,
                  )}
                  caption="%"
                  color={CHART_COLORS.protein}
                  label={t("dashboard.card.nutrition")}
                  progress={today.nutrition.progress}
                  testId="dashboard-ring-nutrition"
                  value={
                    today.nutrition.progress === null
                      ? "—"
                      : number(Math.round(today.nutrition.progress * 100))
                  }
                />
                <AivoRing
                  accessibilityLabel={progressLabel(
                    t("dashboard.card.workout"),
                    today.workout.progress,
                  )}
                  caption={t("dashboard.card.minutes")}
                  color={CHART_COLORS.workout}
                  label={t("dashboard.card.workout")}
                  progress={today.workout.progress}
                  testId="dashboard-ring-workout"
                  value={
                    today.workout.minutes === null
                      ? "—"
                      : number(Math.round(today.workout.minutes))
                  }
                />
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4">
                <Metric
                  label={t("dashboard.body.metric.weight")}
                  value={
                    body.values.weight === null
                      ? t("dashboard.missing")
                      : `${number(Math.round(body.values.weight * 10) / 10)} kg`
                  }
                />
                <Metric
                  label={t("dashboard.body.metric.bmi")}
                  value={
                    body.values.bmi === null
                      ? t("dashboard.missing")
                      : number(Math.round(body.values.bmi * 10) / 10)
                  }
                />
              </dl>
            </Panel>

            <Panel
              data-testid="dashboard-score"
              title={t("dashboard.score.title")}
            >
              {/*
                The score as a ring out of 100, and next to it what shaped
                it. A component that could not be calculated stays an empty
                track, as the server leaves it out of the score.
              */}
              <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                <AivoRing
                  accessibilityLabel={
                    dashboard.score.score === null
                      ? `${t("dashboard.score.title")}: ${t("dashboard.missing")}`
                      : `${t("dashboard.score.title")}: ${number(dashboard.score.score)} / 100`
                  }
                  caption="/ 100"
                  label={t("dashboard.score.title")}
                  progress={
                    dashboard.score.score === null
                      ? null
                      : dashboard.score.score / 100
                  }
                  size={136}
                  strokeWidth={12}
                  testId="dashboard-score-ring"
                  value={
                    dashboard.score.score === null
                      ? "—"
                      : number(dashboard.score.score)
                  }
                />

                {dashboard.score.components.length === 0 ? null : (
                  <div className="flex w-full flex-1 flex-col gap-3">
                    <p className="text-sm font-semibold text-ink">
                      {t("dashboard.score.components")}
                    </p>
                    <AivoMeter
                      rows={dashboard.score.components.map((component) => {
                        const name = t(
                          `dashboard.score.component.${component.id}` as TranslationKey,
                        );
                        return {
                          id: component.id,
                          label: name,
                          color: CHART_COLORS[scoreRole(component.id)],
                          progress: component.value,
                          valueText:
                            component.value === null
                              ? "—"
                              : `${number(Math.round(component.value * 100))}%`,
                          accessibilityLabel: progressLabel(
                            name,
                            component.value,
                          ),
                        };
                      })}
                      testId="dashboard-score-components"
                    />
                  </div>
                )}
              </div>

              <p className="mt-4 text-sm text-muted">
                {t("dashboard.score.hint")}
              </p>
            </Panel>

            <Panel
              data-testid="dashboard-brief"
              title={t("dashboard.section.brief")}
            >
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
            </Panel>
          </>
        ) : null}

        {view === "history" ? (
          <>
            <Panel
              data-testid="dashboard-progress"
              title={t("dashboard.section.progress")}
            >
              <div className="mt-6 flex flex-col gap-6">
                <AivoProgressChart
                  label={t("dashboard.goal.progress")}
                  value={goal.progressPercent}
                  valueLabel={
                    goal.progressPercent === null
                      ? t("dashboard.missing")
                      : `${number(Math.round(goal.progressPercent * 100))}%`
                  }
                />
              </div>

              <div className="mt-7">
                {/*
                  The switch lets the user read the weight or the body mass
                  index. The server decides which one the chart shows, so
                  the switch only offers a metric the data supports.
                */}
                <BodyMetricSwitch
                  available={body.availableMetrics}
                  onSelect={setBodyMetric}
                  selected={body.metric}
                />

                {body.series.points.length === 0 ? (
                  <EmptyText testId="dashboard-chart-empty">
                    {t("dashboard.empty")}
                  </EmptyText>
                ) : (
                  <AivoLineChart
                    color={CHART_COLORS.body}
                    label={
                      body.metric === "bmi"
                        ? t("dashboard.body.metric.bmi")
                        : t("dashboard.body.title")
                    }
                    series={[body.series, body.movingAverageSeries]}
                    target={goal.targetWeightKg}
                  />
                )}
              </div>
            </Panel>

            <Panel
              data-testid="dashboard-activity"
              title={t("dashboard.section.activity")}
            >
              <div className="mt-7">
                {activity.sessionsSeries.points.length === 0 ? (
                  <EmptyText>{t("dashboard.empty")}</EmptyText>
                ) : (
                  <AivoBarChart
                    color={CHART_COLORS.activity}
                    label={t("dashboard.activity.title")}
                    series={[activity.sessionsSeries]}
                  />
                )}
              </div>
            </Panel>

            <Panel
              data-testid="dashboard-workout"
              title={t("dashboard.section.workout")}
            >
              <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Metric
                  label={t("dashboard.card.sessions")}
                  value={number(workout.sessionsThisWeek)}
                />
                <Metric
                  label={t("dashboard.workout.minutesThisWeek")}
                  value={number(Math.round(workout.minutesThisWeek))}
                />
                <Metric
                  label={t("dashboard.workout.planned")}
                  value={
                    workout.plannedSessionsThisWeek === null
                      ? t("dashboard.missing")
                      : number(workout.plannedSessionsThisWeek)
                  }
                />
                <Metric
                  label={t("dashboard.goal.progress")}
                  value={
                    workout.completionRate === null
                      ? t("dashboard.missing")
                      : `${number(Math.round(workout.completionRate * 100))}%`
                  }
                />
              </dl>

              <div className="mt-7">
                {workout.frequencySeries.points.length === 0 ? (
                  <EmptyText>{t("dashboard.empty")}</EmptyText>
                ) : (
                  <AivoBarChart
                    color={CHART_COLORS.workout}
                    label={t("dashboard.workout.title")}
                    series={[workout.frequencySeries]}
                  />
                )}
              </div>

              {/*
                The minutes of every day, as an area: the sessions say how
                often the user trained, the minutes say how much.
              */}
              {hasValues(workout.durationSeries) ? (
                <div className="mt-7" data-testid="dashboard-workout-duration">
                  <ChartTitle>{t("dashboard.workout.durationTitle")}</ChartTitle>
                  <AivoLineChart
                    color={CHART_COLORS.workout}
                    label={t("dashboard.workout.durationTitle")}
                    series={[workout.durationSeries]}
                    variant="area"
                  />
                </div>
              ) : null}
            </Panel>

            <Panel
              data-testid="dashboard-nutrition"
              title={t("dashboard.section.nutrition")}
            >
              {/*
                The macros on one scale: every track fills up to its own
                target, so protein, carbs and fat compare at a glance.
              */}
              <div className="mt-6">
                <ChartTitle>{t("dashboard.nutrition.macros")}</ChartTitle>
                <AivoMeter
                  rows={nutrition.macros.map((macro) => {
                    const name = t(macroKey(macro.id));
                    return {
                      id: macro.id,
                      label: name,
                      color: CHART_COLORS[macroRole(macro.id)],
                      progress: macro.progress,
                      valueText:
                        macro.consumed === null
                          ? t("dashboard.missing")
                          : macro.target === null
                            ? `${number(Math.round(macro.consumed))} g`
                            : t("dashboard.chart.valueOfTarget", {
                                value: number(Math.round(macro.consumed)),
                                target: number(Math.round(macro.target)),
                                unit: "g",
                              }),
                      accessibilityLabel: progressLabel(name, macro.progress),
                    };
                  })}
                  testId="dashboard-macros"
                />
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4">
                <Metric
                  label={t("dashboard.nutrition.adherence")}
                  value={
                    nutrition.calorieAdherence === null
                      ? t("dashboard.missing")
                      : `${number(Math.round(nutrition.calorieAdherence * 100))}%`
                  }
                />
                <Metric
                  label={t("dashboard.nutrition.proteinAdherence")}
                  value={
                    nutrition.proteinAdherence === null
                      ? t("dashboard.missing")
                      : `${number(Math.round(nutrition.proteinAdherence * 100))}%`
                  }
                />
              </dl>

              <div className="mt-7">
                {nutrition.caloriesSeries.points.length === 0 ? (
                  <EmptyText>{t("dashboard.empty")}</EmptyText>
                ) : (
                  <AivoLineChart
                    color={CHART_COLORS.energy}
                    label={t("dashboard.nutrition.title")}
                    series={[nutrition.caloriesSeries]}
                    target={nutrition.calorieTarget}
                  />
                )}
              </div>

              {hasValues(nutrition.proteinSeries) ? (
                <div className="mt-7" data-testid="dashboard-protein">
                  <ChartTitle>{t("dashboard.nutrition.proteinTitle")}</ChartTitle>
                  <AivoLineChart
                    color={CHART_COLORS.protein}
                    label={t("dashboard.nutrition.proteinTitle")}
                    series={[nutrition.proteinSeries]}
                    variant="area"
                  />
                </div>
              ) : null}
            </Panel>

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
                    <li data-testid="dashboard-insight" key={insight.id}>
                      <Card className="p-5">
                        <p className="text-[1.0625rem] font-semibold text-ink">
                          {copyText(locale, insight.title)}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {copyText(locale, insight.message)}
                        </p>
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Each finished week has its own report. */}
            <Link
              className="flex min-h-11 w-fit items-center rounded-full border border-line px-5 text-sm font-semibold text-ink hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              data-testid="dashboard-open-reports"
              href="/progress/reports"
            >
              {t("weeklyReport.history.title")}
            </Link>
          </>
        ) : null}

        {/*
          The section of the next actions was removed at the request of the
          product owner, as on Mobile. The API still sends the
          recommendations.
        */}
      </div>
    </div>
  );
}

/**
 * True when a series has at least one measured value above zero.
 *
 * A flat area at zero says nothing the cards do not already say, so the
 * chart is left out instead.
 */
function hasValues(series: ChartSeries): boolean {
  return series.points.some((point) => point.value !== null && point.value > 0);
}

/**
 * The chart role of a macro and of a component of the score. A metric keeps
 * one color on every chart of the app.
 */
function macroRole(id: "protein" | "carbohydrates" | "fat"): ChartColorRole {
  return id === "protein" ? "protein" : id === "carbohydrates" ? "carbs" : "fat";
}

function scoreRole(id: DashboardScoreComponentId): ChartColorRole {
  switch (id) {
    case "activity":
      return "activity";
    case "workout":
      return "workout";
    case "nutrition":
      return "protein";
    default:
      return "consistency";
  }
}

/** The label of a macro. */
function macroKey(id: "protein" | "carbohydrates" | "fat"): TranslationKey {
  switch (id) {
    case "protein":
      return "dashboard.card.protein";
    case "carbohydrates":
      return "dashboard.card.carbohydrates";
    default:
      return "dashboard.card.fat";
  }
}

function ChartTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-sm font-semibold text-ink">{children}</p>;
}

function EmptyText({
  children,
  testId,
}: {
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <p
      className="text-[1.0625rem] leading-relaxed text-muted"
      data-testid={testId}
    >
      {children}
    </p>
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
