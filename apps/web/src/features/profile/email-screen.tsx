"use client";

import { useCallback, useEffect, useState } from "react";

import type { WeeklyReportPreferences } from "@aivo/types";

import { getSession } from "@/src/features/auth/api";
import {
  getWeeklyReportPreferences,
  saveWeeklyReportPreferences,
} from "@/src/features/weekly-report/api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState, Panel } from "@aivo/ui";

import { ProfileScreenShell } from "./profile-shell";

/**
 * The email of the account.
 *
 * The screen shows the email the account uses and whether the weekly report
 * is delivered to it. Both answers live on the server: the email comes with
 * the session and the delivery comes with the preferences of the report.
 */
type LoadState = "loading" | "ready" | "error";

export function EmailScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [email, setEmail] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<WeeklyReportPreferences | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void Promise.all([getSession(), getWeeklyReportPreferences()])
      .then(([session, reportPreferences]) => {
        if (!active) {
          return;
        }

        setEmail(session.user.email);
        setPreferences(reportPreferences);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "settings.email.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const toggle = useCallback(async () => {
    if (!preferences) {
      return;
    }

    try {
      const stored = await saveWeeklyReportPreferences({
        ...preferences,
        emailEnabled: !preferences.emailEnabled,
      });

      setPreferences(stored);
    } catch (caught) {
      setErrorMessage(failureMessage(caught, "settings.email.saveFailed"));
    }
  }, [failureMessage, preferences]);

  return (
    <ProfileScreenShell
      description={t("settings.email.description")}
      title={t("settings.email.title")}
    >
      {loadState === "loading" ? (
        <p className="text-sm text-muted">{t("common.loading")}</p>
      ) : null}

      {loadState === "error" ? (
        <ErrorState
          onRetry={load}
          retryLabel={t("common.tryAgain")}
          title={t("settings.email.loadFailed")}
        />
      ) : null}

      {loadState === "ready" ? (
        <>
          <Panel title={t("settings.email.currentEmail")}>
            <p className="text-[1.0625rem] text-ink" data-testid="email-current">
              {email ?? t("settings.email.noEmail")}
            </p>
          </Panel>

          <Panel title={t("settings.email.weeklyReport")}>
            <p className="text-sm text-muted">
              {t("settings.email.weeklyReportDescription")}
            </p>

            <label className="mt-4 flex min-h-11 items-center gap-3">
              <input
                checked={preferences?.emailEnabled ?? false}
                data-testid="email-weekly-report"
                disabled={!email}
                onChange={() => void toggle()}
                type="checkbox"
              />
              <span className="text-[1.0625rem] text-ink">
                {t("settings.email.enabled")}
              </span>
            </label>
          </Panel>
        </>
      ) : null}

      {errorMessage ? (
        <p className="text-sm text-danger" data-testid="email-error">
          {errorMessage}
        </p>
      ) : null}
    </ProfileScreenShell>
  );
}
