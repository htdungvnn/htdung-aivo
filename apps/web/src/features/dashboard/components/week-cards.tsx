"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useLocale } from "@/src/features/settings/locale-provider";

import { FieldCard, FieldEyebrow, FieldTitle } from "./field-card";

/**
 * The hero of the history of the week.
 *
 * The hero states the period, the goal of the week and the three movements
 * that shaped it: the change of the weight, the deficit of the calories and
 * the number of sessions.
 *
 * Every number comes from the server. A metric the data does not support
 * stays missing instead of being shown as a zero.
 */
export function WeekHeroCard({
  from,
  to,
  goalProgress,
  weightChange,
  calories,
  sessions,
  plannedSessions,
  completionRate,
  minutes,
  testId,
}: {
  /** The first day of the period, already formatted. */
  from: string;
  /** The last day of the period, already formatted. */
  to: string;
  /** The progress towards the goal of the week, from 0 to 1. */
  goalProgress: number | null;
  /** The change of the weight over the period, already formatted. */
  weightChange: string | null;
  /** The average deficit of the calories of the day. */
  calories: number | null;
  /** The number of sessions of the week. */
  sessions: number;
  /** The number of sessions that were planned for the week. */
  plannedSessions: number | null;
  /** The share of the plan that was completed, from 0 to 1. */
  completionRate: number | null;
  /** The number of minutes that were trained during the week. */
  minutes: number;
  testId?: string;
}) {
  const { t } = useLocale();

  const goalPercent =
    goalProgress === null ? null : Math.round(goalProgress * 100);

  return (
    <FieldCard testId={testId}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <FieldEyebrow>{t("web.dashboard.historyEyebrow")}</FieldEyebrow>
          <FieldTitle>{t("web.dashboard.historyTitle")}</FieldTitle>
          <p className="text-sm text-muted">
            {t("web.dashboard.historyRange", { from, to })}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span className="text-xs font-semibold tracking-wide text-brand uppercase">
            {t("web.dashboard.historyGoal")}
          </span>
          <span
            className="text-2xl font-extrabold tracking-[-0.03em] text-ink tabular-nums"
            data-testid="dashboard-week-goal"
          >
            {goalPercent === null
              ? t("dashboard.missing")
              : t("web.dashboard.historyGoalValue", { percent: goalPercent })}
          </span>
        </div>
      </div>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <HeroEntry
          label={t("web.dashboard.historyWeight")}
          testId="dashboard-week-weight"
          value={weightChange ?? t("dashboard.missing")}
        />
        <HeroEntry
          label={t("web.dashboard.historyCalories")}
          testId="dashboard-week-calories"
          value={
            calories === null
              ? t("dashboard.missing")
              : `${calories} kcal`
          }
        />
        <HeroEntry
          label={t("web.dashboard.historySessions")}
          testId="dashboard-week-sessions"
          value={`${sessions}`}
        />
      </dl>

      <dl className="mt-3 grid gap-3 sm:grid-cols-3">
        <HeroEntry
          label={t("web.dashboard.historyMinutes")}
          testId="dashboard-week-minutes"
          value={`${minutes}`}
        />
        <HeroEntry
          label={t("web.dashboard.historyPlanned")}
          testId="dashboard-week-planned"
          value={
            plannedSessions === null
              ? t("dashboard.missing")
              : t("web.dashboard.historyPlannedValue", {
                  count: plannedSessions,
                })
          }
        />
        <HeroEntry
          label={t("web.dashboard.historyCompletion")}
          testId="dashboard-week-completion"
          value={
            completionRate === null
              ? t("dashboard.missing")
              : `${Math.round(completionRate * 100)}%`
          }
        />
      </dl>
    </FieldCard>
  );
}

/**
 * One movement of the week.
 */
function HeroEntry({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div
      className="flex flex-col gap-1 rounded-[var(--radius-card)] bg-surface-alt px-4 py-3"
      data-testid={testId}
    >
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
        {value}
      </dd>
    </div>
  );
}

/**
 * The card of the training of the week.
 *
 * The card shows the sessions, the minutes and the duration of every day.
 */
export function WeekWorkoutCard({
  sessions,
  plannedSessions,
  minutes,
  completionRate,
  children,
  testId,
}: {
  sessions: number;
  plannedSessions: number | null;
  minutes: number;
  completionRate: number | null;
  children: ReactNode;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <FieldCard testId={testId}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <FieldTitle>{t("dashboard.home.week.workout")}</FieldTitle>

        <span className="rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-muted">
          {sessions}
          {plannedSessions === null ? "" : ` / ${plannedSessions}`} ·{" "}
          {completionRate === null
            ? t("dashboard.missing")
            : `${Math.round(completionRate * 100)}%`}
        </span>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <HeroEntry
          label={t("web.dashboard.historySessions")}
          testId="dashboard-week-sessions-tile"
          value={`${sessions}`}
        />
        <HeroEntry
          label={t("web.dashboard.historyMinutes")}
          testId="dashboard-week-minutes-tile"
          value={t("web.dashboard.historyAverageSession", {
            minutes: sessions > 0 ? Math.round(minutes / sessions) : 0,
          })}
        />
      </dl>

      <div className="mt-6">{children}</div>
    </FieldCard>
  );
}

/**
 * The card of the nutrition of the week.
 *
 * The card shows the macros against their targets and the adherence of the
 * calories and of the protein.
 */
export function WeekNutritionCard({
  children,
  adherence,
  proteinAdherence,
  testId,
}: {
  children: ReactNode;
  /** The share of the tracked days that stayed inside the calorie band. */
  adherence: number | null;
  /** The share of the tracked days that reached the protein target. */
  proteinAdherence: number | null;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <FieldCard testId={testId}>
      <FieldTitle>{t("web.dashboard.historyMacroTitle")}</FieldTitle>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <HeroEntry
          label={t("web.dashboard.historyCalorieAccuracy")}
          testId="dashboard-week-calorie-accuracy"
          value={
            adherence === null
              ? t("dashboard.missing")
              : `${Math.round(adherence * 100)}%`
          }
        />
        <HeroEntry
          label={t("web.dashboard.historyProteinAccuracy")}
          testId="dashboard-week-protein-accuracy"
          value={
            proteinAdherence === null
              ? t("dashboard.missing")
              : `${Math.round(proteinAdherence * 100)}%`
          }
        />
      </dl>

      <div className="mt-6">{children}</div>
    </FieldCard>
  );
}

/**
 * The card of the reports of the week.
 *
 * Every finished week has its own report. The card is the way to it.
 */
export function WeekReportsCard({ testId }: { testId?: string }) {
  const { t } = useLocale();

  return (
    <FieldCard testId={testId}>
      <FieldEyebrow>{t("web.dashboard.historyReports")}</FieldEyebrow>

      <Link
        className="mt-4 flex min-h-11 w-fit items-center gap-2 rounded-full bg-brand-surface px-5 text-sm font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover"
        data-testid="dashboard-open-reports"
        href="/progress/reports"
      >
        {t("web.dashboard.historyOpenReports")}
      </Link>
    </FieldCard>
  );
}
