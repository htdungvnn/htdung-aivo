"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type { AnalysisOverview, AnalysisPeriod } from "@aivo/types";
import {
  ANALYSIS_DIMENSIONS,
  dimensionKey,
  periodKey,
} from "@aivo/analysis-content";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

import { ANALYSIS_PERIODS, getAnalysisOverview } from "./api";
import {
  BodySection,
  GoalSection,
  InsightsSection,
  MovementSection,
  NutritionSection,
  RecoverySection,
  WorkoutSection,
} from "./sections";

/**
 * The analysis dashboard.
 *
 * The dashboard is a report of what the data shows. Every number comes from
 * the server, so the web and the mobile app always show the same thing, and
 * a metric that could not be calculated is shown as missing instead of as a
 * zero.
 */
type LoadState = "loading" | "ready" | "error";

export function AnalysisDashboard() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [period, setPeriod] = useState<AnalysisPeriod>("30d");
  const [overview, setOverview] = useState<AnalysisOverview | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(
    (requestedPeriod: AnalysisPeriod) => {
      let active = true;

      setLoadState("loading");

      void getAnalysisOverview(requestedPeriod)
        .then((result) => {
          if (!active) {
            return;
          }

          setOverview(result);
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
    [failureMessage],
  );

  useEffect(() => load(period), [load, period]);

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

  if (!overview) {
    return null;
  }

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("analysis.title")}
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

        <nav
          aria-label={t("analysis.title")}
          className="flex flex-wrap gap-2"
          data-testid="analysis-dimensions"
        >
          {ANALYSIS_DIMENSIONS.map((dimension) => (
            <Link
              className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:border-brand/40 hover:text-brand"
              href={`/progress/analysis/${dimension}`}
              key={dimension}
            >
              {t(dimensionKey(dimension))}
            </Link>
          ))}
        </nav>

        <BodySection body={overview.body} from={overview.from} to={overview.to} />

        <GoalSection goal={overview.goal} />

        <NutritionSection
          from={overview.from}
          nutrition={overview.nutrition}
          to={overview.to}
        />

        <WorkoutSection
          from={overview.from}
          to={overview.to}
          workout={overview.workout}
        />

        <MovementSection
          from={overview.from}
          movement={overview.movement}
          to={overview.to}
        />

        <RecoverySection recovery={overview.recovery} />

        <InsightsSection insights={overview.insights} />
      </div>
    </div>
  );
}
