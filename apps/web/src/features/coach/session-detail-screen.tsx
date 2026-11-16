"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { sessionView, type SessionView } from "@aivo/coach-content";
import { formatDate, formatNumber } from "@aivo/i18n";
import type { TranslationKey } from "@aivo/i18n";

import { ApiError, getWorkoutSession } from "./api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState, Panel } from "@aivo/ui";

/**
 * The detail of one workout session.
 *
 * The screen shows what the device measured and what the server derived from
 * it. Every number comes from the server: the client never recomputes a
 * repetition, a rate or a load.
 *
 * The form issues are named by the dictionary of AIVO, so the same rule reads
 * the same way in both languages and on both platforms.
 */
type LoadState = "loading" | "ready" | "error";

export function SessionDetailScreen({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [session, setSession] = useState<SessionView | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // The router is kept in a ref: the screen must only reload when the session
  // changes, never because the router object was rebuilt.
  const routerRef = useRef(router);
  routerRef.current = router;

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");
    setErrorMessage(null);

    void getWorkoutSession(sessionId)
      .then((result) => {
        if (!active) {
          return;
        }
        setSession(sessionView(result));
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          routerRef.current.replace("/login");
          return;
        }
        // The API answers with a stable code, so the sentence follows the
        // locale: a missing session says so in the language of the reader.
        setErrorMessage(failureMessage(caught, "coach.session.detailFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [sessionId, failureMessage, t]);

  useEffect(() => load(), [load]);

  if (loadState === "loading") {
    return (
      <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" || session === null) {
    return (
      <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
        <div className="mx-auto max-w-md">
          <ErrorState
            headingLevel={1}
            onRetry={() => load()}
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

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("coach.session.detailTitle")}
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {formatDate(locale, session.completedAt)}
          </p>
        </header>

        <Panel>
          <dl
            className="grid grid-cols-2 gap-4 sm:grid-cols-4"
            data-testid="coach-session-metrics"
          >
            <Metric
              label={t("coach.session.duration")}
              value={t("coach.session.minutes", {
                minutes: session.durationMinutes,
              })}
            />
            <Metric
              label={t("coach.session.reps")}
              value={formatNumber(locale, session.totalReps)}
            />
            <Metric
              label={t("coach.session.validReps")}
              value={formatNumber(locale, session.validReps)}
            />
            <Metric
              label={t("coach.session.exertion")}
              value={
                session.perceivedExertion === null
                  ? t("coach.session.exertionUnknown")
                  : formatNumber(locale, session.perceivedExertion)
              }
            />
          </dl>
        </Panel>

        <section>
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("coach.session.exercises")}
          </h2>

          {session.exercises.length === 0 ? (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              {t("coach.session.noFormIssues")}
            </p>
          ) : (
            <ul
              className="mt-4 flex flex-col gap-3"
              data-testid="coach-session-exercises"
            >
              {session.exercises.map((exercise) => (
                <li
                  className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
                  data-testid={`coach-session-exercise-${exercise.exerciseId}`}
                  key={exercise.exerciseId}
                >
                  <p className="text-[1.0625rem] font-semibold text-ink">
                    {exerciseName(exercise.exerciseId, t)}
                  </p>

                  <p className="mt-1 text-sm text-muted">
                    {t("coach.sessionSummary", {
                      reps: exercise.detectedReps,
                      valid: exercise.validReps,
                    })}
                  </p>

                  {exercise.formIssues.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">
                      {t("coach.session.noFormIssues")}
                    </p>
                  ) : (
                    <ul
                      className="mt-3 flex flex-col gap-1"
                      data-testid={`coach-session-issues-${exercise.exerciseId}`}
                    >
                      {exercise.formIssues.map((issue) => (
                        <li
                          className="text-sm text-muted"
                          data-testid={`coach-session-issue-${issue.ruleId}`}
                          key={issue.ruleId}
                        >
                          {formIssueLabel(issue.ruleId, t)} ·{" "}
                          {t("coach.session.issueCount", { count: issue.count })}
                        </li>
                      ))}
                    </ul>
                  )}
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
 * One metric of the session.
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}

/**
 * The name of an exercise.
 *
 * The name lives in the dictionary of AIVO, so the two languages and the two
 * platforms always call the same exercise the same way.
 */
function exerciseName(
  exerciseId: string,
  t: (key: TranslationKey) => string,
): string {
  return t(`coach.exercise.${exerciseId}.name` as TranslationKey);
}

/**
 * The name of a form issue.
 *
 * A rule the dictionary does not know keeps its identifier, so the screen
 * never shows an empty line.
 */
function formIssueLabel(
  ruleId: string,
  t: (key: TranslationKey) => string,
): string {
  const key = `coach.guide.${ruleId}` as TranslationKey;

  return t(key);
}
