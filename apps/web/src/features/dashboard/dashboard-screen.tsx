"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type {
  ChartSeries,
  DailyMissionsResponse,
  DashboardBodyMetric,
  DashboardResponse,
  DashboardScoreComponentId,
} from "@aivo/types";
import type { ChartColorRole } from "@aivo/theme";
import { copyText, formatNumber, type TranslationKey } from "@aivo/i18n";
import { ErrorState } from "@aivo/ui";

import { TrialChip } from "@/src/features/billing/trial-chip";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";
import { getMissions } from "@/src/features/missions/api";

import { DASHBOARD_PERIODS, getDashboard } from "./api";
import { BodyMetricSwitch } from "./components/body-metric-switch";
import { FieldCard, FieldEyebrow, FieldTitle } from "./components/field-card";
import {
  TodayBiometricsCard,
  TodayCopilotCard,
  TodayRoadmapCard,
  TodayScoreCard,
  TodaySummaryCard,
} from "./components/today-cards";
import {
  WeekHeroCard,
  WeekNutritionCard,
  WeekReportsCard,
  WeekWorkoutCard,
} from "./components/week-cards";
import { briefKey, briefValues, periodKey } from "./view-model";
import { AivoBarChart } from "@/src/features/analysis/charts/aivo-bar-chart";
import { AivoLineChart } from "@/src/features/analysis/charts/aivo-line-chart";
import { AivoMeter } from "@/src/features/analysis/charts/aivo-meter";
import { AivoProgressChart } from "@/src/features/analysis/charts/aivo-progress-chart";
import { AivoRing } from "@/src/features/analysis/charts/aivo-ring";
import { CHART_COLORS } from "@/src/features/analysis/charts/chart-data";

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
 * The content follows the Mobile dashboard: "Hôm nay" holds the roadmap of
 * the day, the coach, the biometrics and the score; "Lịch sử theo tuần"
 * holds the summary of the week, the training, the nutrition and the
 * reports.
 *
 * The screen sits on the forest field of the brand, the same field the Mobile
 * client and the landing page use.
 */
type LoadState = "loading" | "ready" | "error";

export function Dashboard({ view = "today" }: { view?: DashboardView } = {}) {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [period, setPeriod] = useState<DashboardResponse["period"]>("7d");
  const [bodyMetric, setBodyMetric] = useState<DashboardBodyMetric>("weight");
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [missions, setMissions] = useState<DailyMissionsResponse | null>(null);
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

  /*
    The roadmap of the day reads the missions of the day. The widget of the
    missions owns the actions of the missions, so the card only reads the
    state of them.
  */
  useEffect(() => {
    let active = true;

    void getMissions()
      .then((result) => {
        if (active) {
          setMissions(result);
        }
      })
      .catch(() => {
        // The card of the roadmap is a summary: a failed read leaves the
        // dashboard alone.
      });

    return () => {
      active = false;
    };
  }, []);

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
      className="aivo-field bg-canvas px-6 pb-10 text-ink"
      data-testid={isRefreshing ? "dashboard-busy" : undefined}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        {/*
          The period only shapes the history: the rings of today read the day
          itself, so the choice of the period lives in the history tab.
        */}
        {view === "history" ? (
          <div
            aria-label={t("dashboard.view.history")}
            className="flex w-fit flex-wrap gap-1 rounded-full bg-surface-alt p-1"
            role="group"
          >
            {DASHBOARD_PERIODS.map((candidate) => (
              <button
                aria-pressed={candidate === period}
                className={
                  candidate === period
                    ? "min-h-11 rounded-full bg-brand-surface px-4 text-sm font-semibold text-on-brand-surface"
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
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <FieldEyebrow>{t("web.dashboard.eyebrow")}</FieldEyebrow>
                <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                  {t("web.dashboard.title")}
                </h2>
                <p className="text-sm text-muted">
                  {t("web.dashboard.subtitle")}
                </p>
              </div>

              <TrialChip />
            </div>

            <TodayRoadmapCard
              earnedXp={missions?.progress.earnedXp ?? 0}
              missions={missions?.missions.map((mission) => ({
                id: mission.id,
                title: t(`missions.kind.${mission.kind}` as TranslationKey),
                xp: mission.xpReward,
                done: mission.status === "COMPLETED",
              })) ?? []}
              remainingXp={missions?.progress.remainingXp ?? null}
              requiredXp={missions?.progress.requiredXp ?? 0}
              streak={missions?.streak.streak.currentStreak ?? 0}
              testId="dashboard-roadmap"
            />

            <TodayCopilotCard
              brief={brief.map((item) => t(briefKey(item.kind), briefValues(item.values)))}
              href="/coach/chat/new"
              question={t("web.dashboard.aiAskPlaceholder")}
              testId="dashboard-copilot"
            />

            <TodayBiometricsCard
              testId="dashboard-today"
              updatedAt={dashboard.updatedAt ? updatedLabel(dashboard.updatedAt) : undefined}
            >
              {/*
                The day against its targets, as three rings: what was eaten,
                how well the macros match and how long the user trained. The
                nutrition ring takes the place of the steps, which AIVO has
                no source for.
              */}
              <div
                className="grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-3"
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

              <dl className="mt-6 grid grid-cols-2 gap-3">
                <Metric
                  label={t("dashboard.body.metric.weight")}
                  testId="dashboard-weight"
                  value={
                    body.values.weight === null
                      ? t("dashboard.missing")
                      : `${number(Math.round(body.values.weight * 10) / 10)} kg`
                  }
                />
                <Metric
                  label={t("dashboard.body.metric.bmi")}
                  testId="dashboard-bmi"
                  value={
                    body.values.bmi === null
                      ? t("dashboard.missing")
                      : number(Math.round(body.values.bmi * 10) / 10)
                  }
                />
              </dl>
            </TodayBiometricsCard>

            <TodayScoreCard
              components={dashboard.score.components.map((component) => {
                const name = t(
                  `dashboard.score.component.${component.id}` as TranslationKey,
                );

                return {
                  id: component.id,
                  name,
                  progress: component.value,
                  valueText:
                    component.value === null
                      ? "—"
                      : `${number(Math.round(component.value * 100))}%`,
                  accessibilityLabel: progressLabel(name, component.value),
                  color: CHART_COLORS[scoreRole(component.id)],
                };
              })}
              hint={t("web.dashboard.scoreHint")}
              score={dashboard.score.score}
              testId="dashboard-score"
            />

            <TodaySummaryCard
              calories={today.calories.remainingCalories}
              frequency={
                activity.previousSessions === null
                  ? null
                  : {
                      current: activity.sessionsToday,
                      previous: activity.previousSessions,
                    }
              }
              protein={nutrition.proteinAdherence}
              testId="dashboard-summary"
            />
          </>
        ) : null}

        {view === "history" ? (
          <>
            <WeekHeroCard
              calories={nutrition.calorieTarget}
              completionRate={workout.completionRate}
              from={dashboard.from}
              goalProgress={goal.progressPercent}
              minutes={workout.minutesThisWeek}
              plannedSessions={workout.plannedSessionsThisWeek}
              sessions={workout.sessionsThisWeek}
              testId="dashboard-progress"
              to={dashboard.to}
              weightChange={
                body.change === null
                  ? null
                  : `${number(Math.round(body.change * 10) / 10)} kg`
              }
            />

            <WeekWorkoutCard
              completionRate={workout.completionRate}
              minutes={workout.minutesThisWeek}
              plannedSessions={workout.plannedSessionsThisWeek}
              sessions={workout.sessionsThisWeek}
              testId="dashboard-workout"
            >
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
            </WeekWorkoutCard>

            <WeekNutritionCard
              adherence={nutrition.calorieAdherence}
              proteinAdherence={nutrition.proteinAdherence}
              testId="dashboard-nutrition"
            >
              {/*
                The macros on one scale: every track fills up to its own
                target, so protein, carbs and fat compare at a glance.
              */}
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

              {hasValues(nutrition.caloriesSeries) ? (
                <div className="mt-6">
                  <AivoLineChart
                    color={CHART_COLORS.energy}
                    label={t("web.dashboard.historyIntake")}
                    series={[nutrition.caloriesSeries]}
                    target={nutrition.calorieTarget}
                  />
                </div>
              ) : null}
            </WeekNutritionCard>

            {insights.length === 0 ? (
              <FieldCard testId="dashboard-insights">
                <FieldTitle>{t("dashboard.section.insights")}</FieldTitle>
                <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
                  {t("dashboard.insights.empty")}
                </p>
              </FieldCard>
            ) : (
              <section data-testid="dashboard-insights">
                <FieldEyebrow>{t("dashboard.section.insights")}</FieldEyebrow>

                <ul className="mt-4 flex flex-col gap-3">
                  {insights.map((insight) => (
                    <li data-testid="dashboard-insight" key={insight.id}>
                      <FieldCard>
                        <p className="text-[1.0625rem] font-semibold text-ink">
                          {copyText(locale, insight.title)}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {copyText(locale, insight.message)}
                        </p>
                      </FieldCard>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <WeekReportsCard />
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
 * The moment the numbers were calculated, as a readable sentence.
 */
function updatedLabel(updatedAt: string): string {
  const date = new Date(updatedAt);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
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
function Metric({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId?: string;
}) {
  return (
    <div
      className="rounded-[var(--radius-card)] bg-surface-alt px-4 py-3"
      data-testid={testId}
    >
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink tabular-nums">{value}</dd>
    </div>
  );
}
