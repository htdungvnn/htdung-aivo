"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type { WeeklyReport, WeeklyReportListItem } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

import { getLatestWeeklyReport, getWeeklyReports } from "./api";
import { periodTitle } from "./view-model";

/**
 * The history of the weekly reports.
 *
 * The server generates the report of the last completed week when it does
 * not exist yet, so the history always shows the week that just ended. The
 * generation is idempotent: opening the screen twice never creates two
 * reports.
 */
type LoadState = "loading" | "ready" | "error";

export function WeeklyReportList() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [reports, setReports] = useState<WeeklyReportListItem[]>([]);
  const [latest, setLatest] = useState<WeeklyReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getWeeklyReports()
      .then((result) => {
        if (!active) {
          return;
        }

        setReports(result.reports);
        setLoadState("ready");
      })
      .then(() => {
        if (!active) {
          return;
        }

        /*
         * The latest report is a separate read: a failure of it must never
         * hide the history the user came for.
         */
        return getLatestWeeklyReport()
          .then((report) => {
            if (active) {
              setLatest(report);
            }
          })
          .catch(() => {
            if (active) {
              setLatest(null);
            }
          });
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

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("weeklyReport.history.title")}
          </h1>

          <Link
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40"
            href="/progress/reports/preferences"
          >
            {t("weeklyReport.preferences.title")}
          </Link>
        </header>

        {/*
          The report of the week that just ended comes first: the server
          generates it when it does not exist yet, so the screen always opens
          on something.
        */}
        {latest ? (
          <Link
            className="flex flex-col gap-2 rounded-[var(--radius-panel)] border border-brand/40 bg-mist p-6 transition-colors hover:border-brand"
            data-testid="weekly-report-latest"
            href={`/progress/reports/weekly/${latest.id}`}
          >
            <p className="text-xs font-semibold tracking-wide text-brand/70">
              {t("weeklyReport.week", {
                from: latest.periodStart,
                to: latest.periodEnd,
              })}
            </p>

            <p className="text-lg font-bold text-ink">
              {latest.content.headline}
            </p>
          </Link>
        ) : null}

        {reports.length === 0 ? (
          <p
            className="rounded-[var(--radius-panel)] border border-line bg-surface p-8 text-[1.0625rem] leading-relaxed text-muted"
            data-testid="weekly-report-empty"
          >
            {t("weeklyReport.empty")}
          </p>
        ) : (
          <ul className="flex flex-col gap-3" data-testid="weekly-report-list">
            {reports.map((report) => (
              <li key={report.id}>
                <Link
                  className="flex flex-col gap-2 rounded-[var(--radius-panel)] border border-line bg-surface p-6 transition-colors hover:border-brand/40"
                  href={`/progress/reports/weekly/${report.id}`}
                >
                  <p className="text-xs font-semibold tracking-wide text-brand/70">
                    {periodTitle(locale, report)}
                  </p>

                  <p className="text-lg font-bold text-ink">{report.headline}</p>

                  <p className="text-sm text-muted">
                    {report.score === null
                      ? t("weeklyReport.missing")
                      : `${report.score}/100`}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
