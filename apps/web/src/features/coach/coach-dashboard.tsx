"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import type {
  BodyState,
  CoachRecommendation,
  WorkoutSession,
} from "@aivo/types";

import { copyText } from "@aivo/i18n";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

import { getBodyState, getRecommendations, getWorkoutSessions } from "./api";

/**
 * The coach dashboard.
 *
 * The dashboard answers three questions: how ready the user is, what they
 * trained and what the coach suggests next. Every number comes from the
 * server, so the web and the mobile app always show the same thing.
 */
type LoadState = "loading" | "ready" | "error";

export function CoachDashboard() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [bodyState, setBodyState] = useState<BodyState | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [recommendations, setRecommendations] = useState<CoachRecommendation[]>(
    [],
  );
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    void Promise.all([
      getBodyState(),
      getWorkoutSessions(),
      getRecommendations(),
    ])
      .then(([state, sessionList, recommendationList]) => {
        if (!active) {
          return;
        }

        setBodyState(state.bodyState);
        setSessions(sessionList);
        setRecommendations(recommendationList.recommendations);
        setAiUnavailable(recommendationList.aiUnavailable);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "coach.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("coach.loading")}</p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={t("coach.loadFailed")}
            description={
              errorMessage && errorMessage !== t("coach.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => window.location.reload()}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("coach.title")}
          </h1>

          <Link
            className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-brand px-5 text-sm font-bold text-on-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            data-testid="coach-ask-link"
            href="/coach/chat/new"
          >
            {t("coach.chat.newConversation")}
          </Link>
        </div>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="coach-body-state"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-brand/70">
                {t("coach.bodyState")}
              </h2>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
                {copyText(locale, bodyState?.message) ||
                  t("coach.noBodyState")}
              </p>
            </div>

            {bodyState ? (
              <span
                className="rounded-full bg-accent px-4 py-2 text-sm font-bold text-accent-ink"
                data-testid="coach-readiness"
              >
                {t(`coach.readiness.${bodyState.readiness}`)}
              </span>
            ) : null}
          </div>

          {bodyState ? (
            <dl
              className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4"
              data-testid="coach-metrics"
            >
              <Metric
                label={t("coach.recovery")}
                value={`${bodyState.recoveryScore ?? "—"}`}
              />
              <Metric
                label={t("coach.fatigue")}
                value={`${bodyState.fatigueScore ?? "—"}`}
              />
              <Metric
                label={t("coach.quality")}
                value={`${bodyState.movementQualityScore ?? "—"}`}
              />
              <Metric
                label={t("coach.confidence")}
                value={`${Math.round(bodyState.confidence * 100)}%`}
              />
            </dl>
          ) : null}
        </section>

        {aiUnavailable ? (
          <p className="rounded-[var(--radius-card)] border border-line bg-mist px-5 py-4 text-sm text-muted">
            {t("coach.aiUnavailable")}
          </p>
        ) : null}

        <section>
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("coach.recommendations")}
          </h2>

          {recommendations.length === 0 ? (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              {t("coach.noRecommendations")}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {recommendations.map((recommendation) => (
                <li
                  className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
                  data-testid="coach-recommendation"
                  key={recommendation.id}
                >
                  <p className="text-xs font-semibold tracking-wide text-brand/70">
                    {t(`coach.type.${recommendation.type}`)}
                  </p>
                  <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
                    {copyText(locale, recommendation.title)}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {copyText(locale, recommendation.reason)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("coach.sessions")}
            </h2>

            <Link
              className="text-sm font-semibold text-brand"
              data-testid="coach-sessions-link"
              href="/coach/history"
            >
              {t("coach.session.historyTitle")}
            </Link>
          </div>

          {sessions.length === 0 ? (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              {t("coach.noSessions")}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {sessions.slice(0, 10).map((session) => (
                <li
                  className="flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5"
                  data-testid="coach-session-row"
                  key={session.id}
                >
                  <Link
                    className="min-w-0 flex-1"
                    data-testid={`coach-session-link-${session.id}`}
                    href={`/plan/workout/session/${encodeURIComponent(session.sessionId)}`}
                  >
                    <p className="text-[1.0625rem] font-semibold text-ink">
                      {t("coach.sessionSummary", {
                        reps: session.summary.totalReps,
                        valid: session.summary.validReps,
                      })}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {new Date(session.completedAt).toLocaleDateString()}
                    </p>
                  </Link>
                  <span className="shrink-0 text-sm text-muted">
                    {Math.round(session.durationSeconds / 60)} min
                  </span>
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
 * One metric of the body state.
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}
