"use client";

import { useCallback, useEffect, useState } from "react";

import { useRouter } from "next/navigation";
import type { AnalysisMealPhoto, WeeklyReport } from "@aivo/types";
import {
  copyText,
  copyTextList,
  formatNumber,
  formatWeight,
  weeklyFocusKindKey,
  weeklyInsightKindKey,
  weeklyRecoveryInputKey,
  weeklyRecoveryStateKey,
  weeklyTrendKey,
  type TranslationKey,
} from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { MealPhoto } from "@/src/features/nutrition/components/meal-photo";
import { shortDateLabel } from "@/src/features/analysis/charts/chart-data";

import { ErrorState, Paywall } from "@aivo/ui";

import { getWeeklyReport } from "./api";
import { periodTitle, toMetricDisplay } from "./view-model";

/**
 * The weekly report of a week.
 *
 * The screen renders the report the API built: every number, every
 * comparison and every state comes from the server, so the web and the
 * mobile app always tell the same story. A metric that was never recorded
 * is shown as missing, never as a zero.
 */
type LoadState = "loading" | "ready" | "error";

export function WeeklyReportScreen({ reportId }: { reportId: string }) {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();
  const router = useRouter();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getWeeklyReport(reportId)
      .then((result) => {
        if (!active) {
          return;
        }

        setReport(result);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "weeklyReport.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [reportId, failureMessage]);

  useEffect(() => load(), [load]);

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("weeklyReport.loading")}</p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={t("weeklyReport.loadFailed")}
            description={
              errorMessage && errorMessage !== t("weeklyReport.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => load()}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  if (!report) {
    return null;
  }

  const {
    overview,
    goal,
    workout,
    nutrition,
    activity,
    recovery,
    missions,
    body,
    content,
    score,
    depth,
    isFirstReport,
  } = report;

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <p className="text-sm font-semibold tracking-wide text-brand/70">
            {periodTitle(locale, report)}
          </p>

          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {copyText(locale, content.headline)}
          </h1>

          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {copyTextList(locale, content.summary)}
          </p>

          {isFirstReport ? (
            <p
              className="mt-2 rounded-[var(--radius-card)] bg-mist px-4 py-3 text-sm text-muted"
              data-testid="weekly-report-first-week"
            >
              {t("weeklyReport.firstWeek.hint")}
            </p>
          ) : null}
        </header>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-score"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.score")}
          </h2>

          <p className="mt-4 text-5xl font-extrabold tracking-[-0.04em] text-ink">
            {score.score === null ? t("weeklyReport.missing") : score.score}
            {score.score === null ? null : (
              <span className="text-xl font-semibold text-muted">/100</span>
            )}
          </p>

          <p className="mt-2 text-sm text-muted">{t("weeklyReport.score.hint")}</p>

          <ul className="mt-6 flex flex-col gap-2">
            {score.components.map((component) => (
              <li
                className="flex items-center justify-between rounded-[var(--radius-card)] bg-mist px-4 py-3 text-sm"
                key={component.id}
              >
                <span className="font-semibold text-ink">
                  {t(
                    `weeklyReport.score.component.${component.id}` as TranslationKey,
                  )}
                </span>
                <span className="text-muted">
                  {component.value === null
                    ? t("weeklyReport.missing")
                    : `${Math.round(component.value * 100)}%`}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-overview"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.OVERVIEW")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {overview.map((metric) => {
              const display = toMetricDisplay(locale, metric);

              return (
                <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3" key={metric.id}>
                  <dt className="text-xs tracking-wide text-muted">
                    {display.label}
                  </dt>
                  <dd className="mt-1 text-xl font-bold text-ink">
                    {display.value}
                  </dd>
                  {display.trend ? (
                    <dd className="mt-1 text-xs text-muted">{display.trend}</dd>
                  ) : null}
                </div>
              );
            })}
          </dl>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-goal"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.GOAL")}
          </h2>

          <p className="mt-4 text-[1.0625rem] font-semibold text-ink">
            {goal.progressPercent === null
              ? t("weeklyReport.missing")
              : t("weeklyReport.goal.progress", {
                  percent: Math.round(goal.progressPercent * 100),
                })}
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("weeklyReport.goal.startWeight")}
              value={
                goal.startWeightKg === null
                  ? t("weeklyReport.missing")
                  : t("weeklyReport.goal.startWeight", {
                      weight: formatWeight(locale, goal.startWeightKg),
                    })
              }
            />
            <Metric
              label={t("weeklyReport.goal.currentWeight")}
              value={
                goal.currentWeightKg === null
                  ? t("weeklyReport.missing")
                  : t("weeklyReport.goal.currentWeight", {
                      weight: formatWeight(locale, goal.currentWeightKg),
                    })
              }
            />
            <Metric
              label={t("weeklyReport.goal.targetWeight")}
              value={
                goal.targetWeightKg === null
                  ? t("weeklyReport.missing")
                  : t("weeklyReport.goal.targetWeight", {
                      weight: formatWeight(locale, goal.targetWeightKg),
                    })
              }
            />
            <Metric
              label={t("weeklyReport.section.ACTIVITY")}
              value={t("weeklyReport.body.completeness", {
                percent: Math.round(body.dataCompleteness * 100),
              })}
            />
          </dl>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-training"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.TRAINING")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("weeklyReport.metric.workout.sessions")}
              value={t("weeklyReport.workout.sessions", {
                completed: workout.completedSessions,
                planned: workout.plannedSessions ?? "—",
              })}
            />
            <Metric
              label={t("weeklyReport.metric.workout.minutes")}
              value={t("weeklyReport.workout.duration", {
                minutes: workout.durationMinutes,
              })}
            />
            <Metric
              label={t("weeklyReport.metric.missions.completion")}
              value={
                workout.completionRate === null
                  ? t("weeklyReport.missing")
                  : `${Math.round(workout.completionRate * 100)}%`
              }
            />
            <Metric
              label={t("weeklyReport.section.TRAINING")}
              value={
                workout.missedSessions === null
                  ? t("weeklyReport.missing")
                  : t("weeklyReport.workout.missed", {
                      count: workout.missedSessions,
                    })
              }
            />
          </dl>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-nutrition"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.NUTRITION")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("weeklyReport.metric.nutrition.calories")}
              value={
                nutrition.averageCalories === null
                  ? t("weeklyReport.missing")
                  : `${Math.round(nutrition.averageCalories)} kcal`
              }
            />
            <Metric
              label={t("weeklyReport.metric.nutrition.protein")}
              value={
                nutrition.averageProteinGrams === null
                  ? t("weeklyReport.missing")
                  : `${Math.round(nutrition.averageProteinGrams)} g`
              }
            />
            <Metric
              label={t("weeklyReport.section.NUTRITION")}
              value={t("weeklyReport.nutrition.logged", {
                logged: nutrition.loggedDays,
                expected: nutrition.expectedDays,
              })}
            />
            <Metric
              label={t("weeklyReport.section.NUTRITION")}
              value={
                nutrition.calorieAdherence === null
                  ? t("weeklyReport.missing")
                  : `${Math.round(nutrition.calorieAdherence * 100)}%`
              }
            />
          </dl>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-activity"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.ACTIVITY")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("weeklyReport.metric.activity.steps")}
              value={
                activity.steps === null
                  ? t("weeklyReport.missing")
                  : formatNumber(locale, activity.steps)
              }
            />
            <Metric
              label={t("weeklyReport.section.ACTIVITY")}
              value={
                activity.averageDailySteps === null
                  ? t("weeklyReport.missing")
                  : formatNumber(locale, activity.averageDailySteps)
              }
            />
            <Metric
              label={t("weeklyReport.section.ACTIVITY")}
              value={
                activity.activeMinutes === null
                  ? t("weeklyReport.missing")
                  : String(activity.activeMinutes)
              }
            />
            <Metric
              label={t("weeklyReport.section.ACTIVITY")}
              value={
                activity.activeCalories === null
                  ? t("weeklyReport.missing")
                  : String(activity.activeCalories)
              }
            />
          </dl>
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-recovery"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.RECOVERY")}
          </h2>

          <p className="mt-4 text-[1.0625rem] font-semibold text-ink">
            {t(weeklyRecoveryStateKey(recovery.state))}
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("weeklyReport.section.RECOVERY")}
              value={
                recovery.averageSleepMinutes === null
                  ? t("weeklyReport.missing")
                  : `${Math.round(recovery.averageSleepMinutes)} ${t("weeklyReport.unit.min")}`
              }
            />
            <Metric
              label={t("weeklyReport.section.RECOVERY")}
              value={`${recovery.restDays}`}
            />
          </dl>

          {recovery.missingInputs.length > 0 ? (
            <p className="mt-5 text-sm text-muted">
              {t("weeklyReport.recovery.missingInputs", {
                inputs: recovery.missingInputs
                  .map((input) => t(weeklyRecoveryInputKey(input)))
                  .join(", "),
              })}
            </p>
          ) : null}
        </section>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-missions"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.MISSIONS")}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Metric
              label={t("weeklyReport.section.MISSIONS")}
              value={t("weeklyReport.missions.completed", {
                completed: missions.completedMissions,
                total: missions.totalMissions,
              })}
            />
            <Metric
              label={t("weeklyReport.section.MISSIONS")}
              value={t("weeklyReport.missions.perfectDays", {
                count: missions.perfectDays,
              })}
            />
            <Metric
              label={t("weeklyReport.metric.streak.days")}
              value={t("weeklyReport.missions.streak", {
                days: missions.currentStreak,
              })}
            />
            <Metric
              label={t("weeklyReport.section.MISSIONS")}
              value={`${missions.earnedXp} XP`}
            />
          </dl>
        </section>

        <MealPhotoGallery photos={nutrition.mealPhotos ?? []} />

        {/*
          The Free plan keeps a weekly report, so nothing is refused here.
          The panel is the prompt of the depth: it shows the user what the
          paid plan adds, at the place where the user understands the value.
        */}
        {depth === "BASIC" ? (
          <Paywall
            actionLabel={t("weeklyReport.depth.basic.cta")}
            description={t("weeklyReport.depth.basic.body")}
            onAction={() => router.push("/profile/subscription")}
            testId="weekly-report-depth"
            title={t("weeklyReport.depth.basic.title")}
          />
        ) : null}

        {content.highlight ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-mist p-8"
            data-testid="weekly-report-achievements"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("weeklyReport.section.ACHIEVEMENTS")}
            </h2>

            <p className="mt-4 text-[1.0625rem] font-semibold text-ink">
              {copyText(locale, content.highlight.message)}
            </p>
          </section>
        ) : null}

        {content.improvementArea ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
            data-testid="weekly-report-improvement"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t(weeklyInsightKindKey("TRAINING"))}
            </h2>

            <p className="mt-4 text-[1.0625rem] font-semibold text-ink">
              {copyText(locale, content.improvementArea.title)}
            </p>

            <p className="mt-1 text-sm leading-relaxed text-muted">
              {copyText(locale, content.improvementArea.message)}
            </p>

            <p className="mt-3 text-sm leading-relaxed text-ink">
              {copyText(locale, content.improvementArea.suggestion)}
            </p>
          </section>
        ) : null}

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="weekly-report-insights"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("weeklyReport.section.INSIGHTS")}
          </h2>

          {content.insights.length === 0 ? (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              {t("weeklyReport.emptyDetail")}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {content.insights.map((insight, index) => (
                <li
                  className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
                  data-testid="weekly-report-insight"
                  key={`${insight.kind}-${index}`}
                >
                  <p className="text-xs font-semibold tracking-wide text-brand/70">
                    {t(weeklyInsightKindKey(insight.kind))}
                  </p>
                  <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
                    {copyText(locale, insight.title)}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {copyText(locale, insight.message)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {content.nextWeekFocus.length > 0 ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
            data-testid="weekly-report-next-week"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("weeklyReport.section.NEXT_WEEK")}
            </h2>

            <ul className="mt-4 flex flex-col gap-3">
              {content.nextWeekFocus.map((focus) => (
                <li
                  className="rounded-[var(--radius-card)] bg-mist px-4 py-3 text-[1.0625rem] font-semibold text-ink"
                  key={focus.kind}
                >
                  {t(weeklyFocusKindKey(focus.kind), { target: focus.target })}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

/**
 * The photos of the meals of the week.
 *
 * The photo of a meal is the input of its nutrition, so it is shown next to
 * the numbers of the report. A week whose photos were already deleted shows
 * nothing.
 */
function MealPhotoGallery({ photos }: { photos: AnalysisMealPhoto[] }) {
  const { locale, t } = useLocale();

  if (photos.length === 0) {
    return null;
  }

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="weekly-report-meal-photos"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("report.photos.title")}
      </h2>

      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {photos.map((photo) => (
          <li className="flex flex-col gap-2" key={photo.mealId}>
            <MealPhoto
              hasPhoto
              mealId={photo.mealId}
              size={96}
              testID={`weekly-report-photo-${photo.mealId}`}
            />

            <p className="truncate text-sm font-semibold text-ink">
              {photo.name || t("nutrition.loggedMeal")}
            </p>

            <p className="text-xs text-muted">
              {shortDateLabel(locale, photo.date)} ·{" "}
              {formatNumber(locale, photo.calories)} kcal
            </p>

            {photo.aiCalories !== null ? (
              <p
                className="text-xs text-muted"
                data-testid={`weekly-report-photo-ai-${photo.mealId}`}
              >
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

/**
 * One metric of the report.
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}
