"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type { AnalysisPeriod } from "@aivo/types";
import {
  dimensionKey,
  isAnalysisDimension,
  periodKey,
} from "@aivo/analysis-content";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

import { ANALYSIS_PERIODS, readAnalysisDimension } from "./api";
import { DimensionSection } from "./sections";
import type { DimensionDomain } from "@aivo/analysis-content";

/**
 * The screen of a single dimension of the analysis.
 *
 * The screen reads the endpoint of the dimension, so it asks the server for
 * exactly the subject it shows. The overview reads the endpoint of the
 * overview. Both render the same sections, so a dimension never says one
 * thing here and another thing on the overview.
 */
type LoadState = "loading" | "ready" | "error";

export function AnalysisDimensionScreen({
  dimension,
}: {
  dimension: string;
}) {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [period, setPeriod] = useState<AnalysisPeriod>("30d");
  const [domain, setDomain] = useState<DimensionDomain | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(
    (requestedPeriod: AnalysisPeriod) => {
      if (!isAnalysisDimension(dimension)) {
        setLoadState("error");
        return;
      }

      let active = true;

      setLoadState("loading");

      void readAnalysisDimension(dimension, requestedPeriod)
        .then((result) => {
          if (!active) {
            return;
          }

          setDomain(result);
          setLoadState("ready");
        })
        .catch((caught) => {
          if (!active) {
            return;
          }

          setErrorMessage(failureMessage(caught, "analysis.loadFailed"));
          setLoadState("error");
        });

      return () => {
        active = false;
      };
    },
    [dimension, failureMessage],
  );

  useEffect(() => load(period), [load, period]);

  if (!isAnalysisDimension(dimension)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-ink">
            {t("analysis.loadFailed")}
          </h1>
          <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
            {t("analysis.insights.empty")}
          </p>
          <Link
            className="mt-8 inline-block rounded-full bg-brand-surface px-7 py-4 text-base font-semibold text-white"
            href="/progress"
          >
            {t("analysis.title")}
          </Link>
        </div>
      </div>
    );
  }

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("analysis.loading")}</p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={t("analysis.loadFailed")}
            description={
              errorMessage && errorMessage !== t("analysis.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => load(period)}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  if (!domain) {
    return null;
  }

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t(dimensionKey(dimension))}
          </h1>

          <div
            aria-label={t("analysis.title")}
            className="flex gap-1 rounded-full bg-mist p-1"
            role="group"
          >
            {ANALYSIS_PERIODS.map((candidate) => (
              <button
                aria-pressed={candidate === period}
                className={
                  candidate === period
                    ? "rounded-full bg-brand-surface px-4 py-2 text-sm font-semibold text-white"
                    : "rounded-full px-4 py-2 text-sm font-semibold text-muted"
                }
                key={candidate}
                onClick={() => setPeriod(candidate)}
                type="button"
              >
                {t(periodKey(candidate))}
              </button>
            ))}
          </div>
        </header>

        <DimensionSection dimension={dimension} domain={domain} />

        <Link
          className="self-start rounded-full border border-line px-6 py-3 text-sm font-semibold text-muted transition-colors hover:border-brand/40 hover:text-brand"
          href="/progress"
        >
          {t("analysis.title")}
        </Link>
      </div>
    </div>
  );
}
