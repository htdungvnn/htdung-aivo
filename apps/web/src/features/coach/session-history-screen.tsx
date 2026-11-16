"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { sessionViews, type SessionView } from "@aivo/coach-content";
import { formatDate } from "@aivo/i18n";

import { ApiError, getWorkoutSessions } from "./api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { EmptyState, ErrorState, Panel } from "@aivo/ui";

/**
 * The history of the workout sessions.
 *
 * The screen answers the question "what did I train, and how did it go?".
 * Every number comes from the summary the server derived: the client never
 * recomputes a repetition or a rate.
 *
 * The detail of a session lives on its own screen, so a session can be
 * opened from a deep link and from the list.
 */
type LoadState = "loading" | "ready" | "error";

export function SessionHistoryScreen() {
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

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("coach.session.historyTitle")}
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("coach.session.historyDescription")}
          </p>
        </header>

        {loadState === "loading" ? (
          <p className="text-sm text-muted">{t("common.loading")}</p>
        ) : null}

        {loadState === "error" ? (
          <ErrorState
            headingLevel={2}
            onRetry={() => load()}
            retryLabel={t("common.tryAgain")}
            title={t("coach.session.detailFailed")}
            description={
              errorMessage && errorMessage !== t("coach.session.detailFailed")
                ? errorMessage
                : undefined
            }
          />
        ) : null}

        {loadState === "ready" && sessions.length === 0 ? (
          <EmptyState
            description={t("coach.session.historyDescription")}
            title={t("coach.session.historyEmpty")}
          />
        ) : null}

        {loadState === "ready" && sessions.length > 0 ? (
          <ul className="flex flex-col gap-3" data-testid="coach-session-list">
            {sessions.map((session) => (
              <li key={session.id}>
                <Link
                  className="flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 transition-colors hover:border-brand/40"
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

                  <span className="shrink-0 text-sm text-muted">
                    {t("coach.session.minutes", {
                      minutes: session.durationMinutes,
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
