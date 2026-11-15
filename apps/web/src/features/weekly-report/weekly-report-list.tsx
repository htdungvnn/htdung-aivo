"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type { WeeklyReportListItem } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { getWeeklyReports } from "./api";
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
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-ink">
            {t("weeklyReport.loadFailed")}
          </h1>
          {errorMessage !== t("weeklyReport.loadFailed") ? (
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
              {errorMessage}
            </p>
          ) : null}
          <button
            className="mt-8 rounded-full bg-brand-surface px-7 py-4 text-base font-semibold text-white"
            onClick={() => load()}
            type="button"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header>
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("weeklyReport.history.title")}
          </h1>
        </header>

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
