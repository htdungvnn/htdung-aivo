"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type {
  AnalysisMealPhoto,
  AnalysisOverview,
  AnalysisPeriod,
  ChartSeries,
} from "@aivo/types";
import { periodKey } from "@aivo/analysis-content";
import { formatNumber, formatWeight } from "@aivo/i18n";
import { ErrorState } from "@aivo/ui";

import {
  ANALYSIS_PERIODS,
  getAnalysisOverview,
} from "@/src/features/analysis/api";
import { AivoBarChart } from "@/src/features/analysis/charts/aivo-bar-chart";
import { AivoLineChart } from "@/src/features/analysis/charts/aivo-line-chart";
import {
  CHART_COLORS,
  pivotSeries,
  shortDateLabel,
} from "@/src/features/analysis/charts/chart-data";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { MealPhoto } from "@/src/features/nutrition/components/meal-photo";

/**
 * The report of the last 7 or the last 30 days.
 *
 * One format for both periods: a summary table with the targets, the charts
 * of the period and the values of every day. Every number comes from the
 * analysis engine of the server (`GET /analysis/overview`); the page only
 * lays the values out, and no model writes a word of it.
 */
type LoadState = "loading" | "ready" | "error";

export function ReportScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [period, setPeriod] = useState<AnalysisPeriod>("7d");
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [overview, setOverview] = useState<AnalysisOverview | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(
    (requested: AnalysisPeriod) => {
      let active = true;

      setLoadState("loading");

      void getAnalysisOverview(requested)
        .then((result) => {
          if (active) {
            setOverview(result);
            setLoadState("ready");
          }
        })
        .catch((caught) => {
          if (active) {
            setErrorMessage(failureMessage(caught, "report.loadFailed"));
            setLoadState("error");
          }
        });

      return () => {
        active = false;
      };
    },
    [failureMessage],
  );

  useEffect(() => load(period), [load, period]);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
              {t("report.title")}
            </h1>
            <p className="text-[1.0625rem] text-muted">
              {t("report.subtitle", { period: t(periodKey(period)) })}
            </p>
          </div>

          <div
            aria-label={t("report.periodSwitch")}
            className="flex gap-1 rounded-full bg-mist p-1"
            role="group"
          >
            {ANALYSIS_PERIODS.map((candidate) => (
              <button
                aria-pressed={candidate === period}
                className={
                  candidate === period
                    ? "min-h-11 rounded-full bg-brand-surface px-4 py-2 text-sm font-semibold text-white"
                    : "min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-muted hover:text-ink"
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

        {loadState === "loading" ? (
          <p className="text-sm text-muted" role="status">
            {t("report.loading")}
          </p>
        ) : null}

        {loadState === "error" ? (
          <ErrorState
            headingLevel={2}
            title={t("report.loadFailed")}
            description={
              errorMessage && errorMessage !== t("report.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => load(period)}
            retryLabel={t("common.tryAgain")}
          />
        ) : null}

        {loadState === "ready" && overview ? (
          <ReportContent overview={overview} />
        ) : null}

        <Link
          className="self-start rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-brand"
          href="/progress/reports/weekly"
        >
          {t("report.weeklyHistory")}
        </Link>
      </div>
    </div>
  );
}

function ReportContent({ overview }: { overview: AnalysisOverview }) {
  const { locale, t } = useLocale();
  const { body, nutrition, workout } = overview;
  const missing = t("report.missing");

  const number = (value: number | null) =>
    value === null ? missing : formatNumber(locale, Math.round(value));

  const rows: { label: string; value: string }[] = [
    {
      label: t("report.summary.sessions"),
      value: `${workout.completedSessions} / ${workout.plannedSessions ?? missing}`,
    },
    {
      label: t("report.summary.minutes"),
      value: t("report.summary.minutesValue", {
        minutes: formatNumber(locale, workout.durationMinutes),
      }),
    },
    {
      label: t("report.summary.calories"),
      value: `${number(nutrition.averageCalories)} / ${number(nutrition.targetCalories)} kcal`,
    },
    {
      label: t("report.summary.protein"),
      value: `${number(nutrition.averageProteinGrams)} / ${number(nutrition.targetProteinGrams)} g`,
    },
    {
      label: t("report.summary.loggedDays"),
      value: `${nutrition.trackedDays} / ${nutrition.expectedDays}`,
    },
    {
      label: t("report.summary.weight"),
      value:
        body.currentWeightKg === null
          ? missing
          : formatWeight(locale, body.currentWeightKg),
    },
    {
      label: t("report.summary.weightChange"),
      value:
        body.weightChangeKg === null
          ? missing
          : formatWeight(locale, body.weightChangeKg),
    },
  ];

  return (
    <>
      <section
        className="rounded-[var(--radius-panel)] border border-line bg-surface p-6 sm:p-8"
        data-testid="report-summary"
      >
        <h2 className="text-sm font-semibold tracking-wide text-brand/70">
          {t("report.summary.title")}
        </h2>

        <table className="mt-4 w-full text-left text-[0.9375rem]">
          <thead className="sr-only">
            <tr>
              <th scope="col">{t("report.summary.metric")}</th>
              <th scope="col">{t("report.summary.value")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-t border-line first:border-t-0" key={row.label}>
                <th className="py-3 pr-4 font-medium text-muted" scope="row">
                  {row.label}
                </th>
                <td className="py-3 text-right font-semibold tabular-nums text-ink">
                  {row.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <ChartPanel
          series={nutrition.caloriesSeries}
          title={t("report.chart.calories")}
        >
          <AivoLineChart
            color={CHART_COLORS.energy}
            label={t("report.chart.calories")}
            series={[nutrition.caloriesSeries]}
            target={nutrition.targetCalories}
            variant="area"
          />
        </ChartPanel>

        <ChartPanel
          series={nutrition.proteinSeries}
          title={t("report.chart.protein")}
        >
          <AivoBarChart
            color={CHART_COLORS.protein}
            label={t("report.chart.protein")}
            series={[nutrition.proteinSeries]}
          />
        </ChartPanel>

        <ChartPanel series={workout.loadSeries} title={t("report.chart.training")}>
          <AivoBarChart
            color={CHART_COLORS.workout}
            label={t("report.chart.training")}
            series={[workout.loadSeries]}
          />
        </ChartPanel>

        <ChartPanel series={body.weightSeries} title={t("report.chart.weight")}>
          <AivoLineChart
            color={CHART_COLORS.body}
            label={t("report.chart.weight")}
            series={[body.weightSeries]}
            target={body.targetWeightKg}
          />
        </ChartPanel>
      </div>

      <MealPhotoGallery photos={nutrition.mealPhotos ?? []} />

      <DailyTable overview={overview} />
    </>
  );
}

/**
 * The photos of the meals of the period.
 *
 * The photo of a meal is the input of its nutrition, so it is shown next to
 * the numbers of the report. A period whose photos were already deleted
 * shows nothing.
 */
function MealPhotoGallery({ photos }: { photos: AnalysisMealPhoto[] }) {
  const { locale, t } = useLocale();

  if (photos.length === 0) {
    return null;
  }

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-6 sm:p-8"
      data-testid="report-meal-photos"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("report.photos.title")}
      </h2>

      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {photos.map((photo) => (
          <li className="flex flex-col gap-2" key={photo.mealId}>
            <MealPhoto
              hasPhoto
              mealId={photo.mealId}
              size={96}
              testID={`report-photo-${photo.mealId}`}
            />

            <p className="truncate text-sm font-semibold text-ink">
              {photo.name || t("nutrition.loggedMeal")}
            </p>

            <p className="text-xs text-muted">
              {shortDateLabel(locale, photo.date)} ·{" "}
              {formatNumber(locale, photo.calories)} kcal
            </p>

            {photo.aiCalories !== null ? (
              <p className="text-xs text-muted" data-testid={`report-photo-ai-${photo.mealId}`}>
                {t("report.photos.aiEstimate", {
                  calories: formatNumber(locale, photo.aiCalories),
                })}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ChartPanel({
  title,
  series,
  children,
}: {
  title: string;
  series: ChartSeries;
  children: React.ReactNode;
}) {
  const { t } = useLocale();

  return (
    <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-6">
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">{title}</h2>
      <div className="mt-4">
        {series.points.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            {t("report.chart.empty")}
          </p>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

/**
 * The values of every day that carries data.
 *
 * The rows are the series of the server aligned on their date; a day that a
 * series does not carry shows a dash, never a zero.
 */
function DailyTable({ overview }: { overview: AnalysisOverview }) {
  const { locale, t } = useLocale();
  const { body, nutrition, workout } = overview;
  const missing = t("report.missing");

  const days = pivotSeries([
    nutrition.caloriesSeries,
    nutrition.proteinSeries,
    workout.loadSeries,
    body.weightSeries,
  ]);

  const cell = (value: string | number | null, decimals = false) =>
    typeof value === "number"
      ? formatNumber(locale, decimals ? value : Math.round(value))
      : missing;

  return (
    <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-6 sm:p-8">
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("report.daily.title")}
      </h2>

      {days.length === 0 ? (
        <p className="mt-4 text-[1.0625rem] text-muted" data-testid="report-daily-empty">
          {t("report.daily.empty")}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table
            className="w-full min-w-[32rem] text-left text-sm tabular-nums"
            data-testid="report-daily"
          >
            <thead>
              <tr className="text-xs text-muted">
                <th className="py-2 pr-4 font-medium" scope="col">{t("report.daily.date")}</th>
                <th className="py-2 pr-4 text-right font-medium" scope="col">{t("report.daily.calories")}</th>
                <th className="py-2 pr-4 text-right font-medium" scope="col">{t("report.daily.protein")}</th>
                <th className="py-2 pr-4 text-right font-medium" scope="col">{t("report.daily.training")}</th>
                <th className="py-2 text-right font-medium" scope="col">{t("report.daily.weight")}</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr className="border-t border-line" key={day.date}>
                  <th className="py-2.5 pr-4 font-medium text-ink" scope="row">
                    {shortDateLabel(locale, day.date)}
                  </th>
                  <td className="py-2.5 pr-4 text-right text-ink">
                    {cell(day[nutrition.caloriesSeries.id] ?? null)}
                  </td>
                  <td className="py-2.5 pr-4 text-right text-ink">
                    {cell(day[nutrition.proteinSeries.id] ?? null)}
                  </td>
                  <td className="py-2.5 pr-4 text-right text-ink">
                    {cell(day[workout.loadSeries.id] ?? null)}
                  </td>
                  <td className="py-2.5 text-right text-ink">
                    {cell(day[body.weightSeries.id] ?? null, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
