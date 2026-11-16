"use client";

import { useCallback, useEffect, useState } from "react";

import { NOTIFICATION_CATEGORIES } from "@aivo/settings-content";
import type { WeeklyReportPreferences } from "@aivo/types";

import { getWeeklyReportPreferences, saveWeeklyReportPreferences } from "@/src/features/weekly-report/api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState, Panel } from "@aivo/ui";

import { ProfileScreenShell } from "./profile-shell";

/**
 * The notifications of the user.
 *
 * AIVO has no push infrastructure yet, so the only notification it can
 * really deliver is the weekly report, which travels by email. The other
 * categories are listed so the user knows they exist, and they are marked
 * as unavailable instead of pretending to be a switch that does nothing.
 */
type LoadState = "loading" | "ready" | "error";

export function NotificationsScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [preferences, setPreferences] = useState<WeeklyReportPreferences | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getWeeklyReportPreferences()
      .then((result) => {
        if (!active) {
          return;
        }

        setPreferences(result);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(
          failureMessage(caught, "settings.notifications.loadFailed"),
        );
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const toggleWeeklyReport = useCallback(async () => {
    if (!preferences) {
      return;
    }

    try {
      const stored = await saveWeeklyReportPreferences({
        ...preferences,
        enabled: !preferences.enabled,
      });

      setPreferences(stored);
    } catch (caught) {
      setErrorMessage(
        failureMessage(caught, "settings.notifications.saveFailed"),
      );
    }
  }, [failureMessage, preferences]);

  return (
    <ProfileScreenShell
      description={t("settings.notifications.description")}
      title={t("settings.notifications.title")}
    >
      {loadState === "loading" ? (
        <p className="text-sm text-muted">{t("common.loading")}</p>
      ) : null}

      {loadState === "error" ? (
        <ErrorState
          onRetry={load}
          retryLabel={t("common.tryAgain")}
          title={t("settings.notifications.loadFailed")}
        />
      ) : null}

      {loadState === "ready" ? (
        <Panel title={t("settings.notifications.title")}>
          <ul className="flex flex-col">
            {NOTIFICATION_CATEGORIES.map((category, index) => (
              <li
                className={`flex flex-wrap items-start justify-between gap-4 py-4 ${
                  index === 0 ? "" : "border-t border-line"
                }`}
                key={category.id}
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[1.0625rem] font-medium text-ink">
                    {t(category.labelKey)}
                  </span>
                  <span className="text-sm text-muted">
                    {category.available
                      ? t(category.descriptionKey)
                      : t("settings.notifications.unavailableDescription")}
                  </span>
                </div>

                {category.id === "weeklyReport" && preferences ? (
                  <label className="flex min-h-11 items-center gap-3">
                    <span className="text-sm text-muted">
                      {preferences.enabled
                        ? t("settings.integrations.verified")
                        : t("settings.email.notSet")}
                    </span>
                    <input
                      checked={preferences.enabled}
                      data-testid="notifications-weekly-report"
                      onChange={() => void toggleWeeklyReport()}
                      type="checkbox"
                    />
                  </label>
                ) : (
                  <span className="rounded-full border border-line px-3 py-1 text-xs font-semibold tracking-wide text-muted uppercase">
                    {t("settings.notifications.unavailable")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {errorMessage ? (
        <p className="text-sm text-danger" data-testid="notifications-error">
          {errorMessage}
        </p>
      ) : null}
    </ProfileScreenShell>
  );
}
