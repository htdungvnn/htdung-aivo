"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  sessionQualityTrend,
  sessionsByExercise,
  sessionTotals,
  sessionViews,
  type SessionView,
} from "@aivo/coach-content";
import { formatDate, formatNumber } from "@aivo/i18n";
import type { TranslationKey } from "@aivo/i18n";

import { EmptyState, ErrorState } from "@aivo/ui";

import { ApiError, getWorkoutSessions } from "./api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { AivoLineChart } from "@/src/features/analysis/charts/aivo-line-chart";
import { CHART_COLORS } from "@/src/features/analysis/charts/chart-data";
import {
  FieldCard,
  FieldEyebrow,
  FieldTitle,
  FieldTile,
} from "@/src/features/dashboard/components/field-card";

/**
 * The log of the sessions.
 *
 * The screen answers the question "what did I train, and how did it go?".
 * Every number comes from the summary the server derived: the client never
 * recomputes a repetition or a rate, and it never rates a session on its
 * own.
 *
 * The totals and the trend are derived from the sessions the server sent,
 * in `sessionTotals` and `sessionQualityTrend` of `@aivo/coach-content`, so
 * the Web app and the Mobile app read the same history.
 */
type LoadState = "loading" | "ready" | "error";

export function CoachHistoryScreen() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [sessions, setSessions] = useState<SessionView[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");
    setErrorMessage(null);

    void getWorkoutSessions()
      .then((result) => {
        if (!active) {
          return;
        }
        setSessions(sessionViews(result));
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          router.replace("/login");
          return;
        }
        setErrorMessage(failureMessage(caught, "coach.session.detailFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage, router]);

  useEffect(() => load(), [load]);

  const totals = useMemo(() => sessionTotals(sessions), [sessions]);
  const trend = useMemo(() => sessionQualityTrend(sessions), [sessions]);
  const exercises = useMemo(() => sessionsByExercise(sessions), [sessions]);

  const number = (value: number): string => formatNumber(locale, value);

  if (loadState === "error") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={2}
            onRetry={load}
            retryLabel={t("common.tryAgain")}
            title={t("coach.session.detailFailed")}
            description={
              errorMessage && errorMessage !== t("coach.session.detailFailed")
                ? errorMessage
                : undefined
            }
          />
        </div>
      </div>
    );
  }

  if (loadState === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div data-testid="coach-history">
        <EmptyState
          description={t("web.coach.history.subtitle")}
          title={t("web.coach.history.empty")}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" data-testid="coach-history">
      <FieldCard testId="coach-history-totals">
        <FieldTitle>{t("web.coach.history.title")}</FieldTitle>

        <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <FieldTile
            label={t("web.coach.history.totalSessions")}
            testId="coach-history-sessions"
            value={number(totals.sessionCount)}
          />
          <FieldTile
            label={t("web.coach.history.totalMinutes")}
            testId="coach-history-minutes"
            value={t("coach.session.minutes", {
              minutes: totals.totalMinutes,
            })}
          />
          <FieldTile
            label={t("web.coach.history.validRate")}
            testId="coach-history-valid-rate"
            value={
              totals.validRepRate === null
                ? t("web.coach.overview.missing")
                : `${number(Math.round(totals.validRepRate * 100))}%`
            }
          />
          <FieldTile
            label={t("web.coach.history.formIssues")}
            testId="coach-history-form-issues"
            value={number(totals.formIssueCount)}
          />
        </dl>
      </FieldCard>

      <FieldCard testId="coach-history-trend">
        <div className="flex flex-col gap-1">
          <FieldEyebrow>{t("web.coach.history.trendTitle")}</FieldEyebrow>
          <p className="text-sm text-muted">{t("web.coach.history.trendHint")}</p>
        </div>

        <div className="mt-6">
          <AivoLineChart
            color={CHART_COLORS.workout}
            label={t("web.coach.history.trendTitle")}
            series={[
              {
                id: "completion",
                labelKey: "web.coach.history.validRate",
                unit: "%",
                points: trend.map((point) => ({
                  timestamp: point.date,
                  value: Math.round(point.value * 100),
                })),
              },
            ]}
          />
        </div>
      </FieldCard>

      <FieldCard testId="coach-history-exercises">
        <FieldTitle>{t("web.coach.history.exercisesTitle")}</FieldTitle>

        <ul className="mt-6 flex flex-col gap-3">
          {exercises.map((exercise) => (
            <li className="flex items-center justify-between gap-4" key={exercise.exerciseId}>
              <span className="text-[1.0625rem] font-semibold text-ink">
                {t(
                  `coach.exercise.${exercise.exerciseId}.name` as TranslationKey,
                )}
              </span>
              <span className="shrink-0 text-sm text-muted">
                {t("web.coach.history.exerciseCount", {
                  count: exercise.sessionCount,
                })}
              </span>
            </li>
          ))}
        </ul>
      </FieldCard>

      <section className="flex flex-col gap-4">
        <FieldEyebrow>{t("web.coach.history.timelineTitle")}</FieldEyebrow>

        <ul className="flex flex-col gap-3" data-testid="coach-session-list">
          {sessions.map((session) => (
            <li key={session.id}>
              <Link
                className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 transition-colors hover:border-brand/40"
                data-testid={`coach-session-row-${session.id}`}
                href={`/plan/workout/session/${encodeURIComponent(session.sessionId)}`}
              >
                <div className="min-w-0">
                  <p className="text-[1.0625rem] font-semibold text-ink">
                    {t("coach.sessionSummary", {
                      reps: session.totalReps,
                      valid: session.validReps,
                    })}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {formatDate(locale, session.completedAt)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm text-muted">
                    {t("coach.session.minutes", {
                      minutes: session.durationMinutes,
                    })}
                  </span>
                  {session.formIssueCount === 0 ? (
                    <span className="text-xs font-semibold text-brand">
                      {t("coach.session.noFormIssues")}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-danger">
                      {t("coach.session.issueCount", {
                        count: session.formIssueCount,
                      })}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
