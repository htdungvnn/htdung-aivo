"use client";

import { useCallback, useEffect, useState } from "react";

import type { WeeklyReportDetailLevel, WeeklyReportPreferences } from "@aivo/types";
import { weeklyDeliveryDayKey, weeklyDetailLevelKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState, Panel } from "@aivo/ui";

import { getWeeklyReportPreferences, saveWeeklyReportPreferences } from "./api";

/**
 * The preferences of the weekly report.
 *
 * The screen tells the server when the report arrives and how much of it the
 * email carries. The server owns the report and the delivery, so the screen
 * only declares the preference.
 */
type LoadState = "loading" | "ready" | "error";
type SaveState = "idle" | "saving" | "saved" | "error";

const DETAIL_LEVELS: readonly WeeklyReportDetailLevel[] = [
  "FULL",
  "SUMMARY",
  "MINIMAL",
];

export function WeeklyReportPreferencesScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [preferences, setPreferences] = useState<WeeklyReportPreferences | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");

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

        setErrorMessage(failureMessage(caught, "weeklyReport.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const save = useCallback(
    async (changes: Partial<WeeklyReportPreferences>) => {
      if (!preferences) {
        return;
      }

      setSaveState("saving");

      try {
        const stored = await saveWeeklyReportPreferences({
          ...preferences,
          ...changes,
        });

        setPreferences(stored);
        setSaveState("saved");
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "weeklyReport.preferences.saveFailed"));
        setSaveState("error");
      }
    },
    [failureMessage, preferences],
  );

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("weeklyReport.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" || !preferences) {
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

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("weeklyReport.preferences.title")}
        </h1>
      </header>

      <Panel title={t("weeklyReport.preferences.title")}>
        <div className="flex flex-col gap-6">
          <label className="flex items-center justify-between gap-4">
            <span className="text-[1.0625rem] font-medium text-ink">
              {t("weeklyReport.preferences.enabled")}
            </span>

            <input
              checked={preferences.enabled}
              className="h-6 w-6"
              data-testid="weekly-report-enabled"
              onChange={(event) => void save({ enabled: event.target.checked })}
              type="checkbox"
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <span className="text-[1.0625rem] font-medium text-ink">
              {t("weeklyReport.preferences.emailEnabled")}
            </span>

            <input
              checked={preferences.emailEnabled}
              className="h-6 w-6"
              data-testid="weekly-report-email-enabled"
              onChange={(event) =>
                void save({ emailEnabled: event.target.checked })
              }
              type="checkbox"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("weeklyReport.preferences.deliveryDay")}
            </span>

            <select
              className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="weekly-report-delivery-day"
              onChange={(event) =>
                void save({ deliveryDay: Number(event.target.value) })
              }
              value={preferences.deliveryDay}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                <option key={day} value={day}>
                  {t(weeklyDeliveryDayKey(day))}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("weeklyReport.preferences.deliveryTime")}
            </span>

            <input
              className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="weekly-report-delivery-hour"
              max={23}
              min={0}
              onChange={(event) =>
                void save({ deliveryHour: Number(event.target.value) })
              }
              type="number"
              value={preferences.deliveryHour}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("weeklyReport.preferences.detailLevel")}
            </span>

            <select
              className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="weekly-report-detail-level"
              onChange={(event) =>
                void save({
                  detailLevel: event.target.value as WeeklyReportDetailLevel,
                })
              }
              value={preferences.detailLevel}
            >
              {DETAIL_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {t(weeklyDetailLevelKey(level))}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-ink">
              {t("weeklyReport.preferences.timezone")}
            </span>

            <span className="text-[1.0625rem] text-muted" data-testid="weekly-report-timezone">
              {preferences.timezone}
            </span>
          </div>

          {saveState === "saved" ? (
            <p className="text-sm text-brand" data-testid="weekly-report-preferences-saved">
              {t("weeklyReport.preferences.saved")}
            </p>
          ) : null}

          {saveState === "error" && errorMessage ? (
            <p className="text-sm text-danger" data-testid="weekly-report-preferences-error">
              {errorMessage}
            </p>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}
