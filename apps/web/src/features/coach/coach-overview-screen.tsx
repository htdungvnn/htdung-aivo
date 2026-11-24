"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type {
  BodyState,
  CoachRecommendation,
  WorkoutSession,
} from "@aivo/types";
import {
  bodyStateView,
  sessionViews,
  type BodyStateView,
  type SessionView,
} from "@aivo/coach-content";
import { copyText, formatNumber } from "@aivo/i18n";
import type { TranslationKey } from "@aivo/i18n";

import { ErrorState } from "@aivo/ui";

import { getBodyState, getRecommendations, getWorkoutSessions } from "./api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { AivoRing } from "@/src/features/analysis/charts/aivo-ring";
import { CHART_COLORS } from "@/src/features/analysis/charts/chart-data";
import {
  FieldCard,
  FieldEyebrow,
  FieldTitle,
  FieldTile,
} from "@/src/features/dashboard/components/field-card";

/**
 * The overview of the Coach workspace.
 *
 * The screen answers the question "how ready am I, and what should I do
 * today?". Every number comes from the server, so the web app and the
 * mobile app always show the same thing, and a metric that could not be
 * calculated is shown as missing instead of as a zero.
 *
 * The screen shows only what the data supports. The design carried a heart
 * rate, a sleep score and a wearable; AIVO has no such source, so the
 * screen shows the readiness, the recovery, the fatigue, the quality of the
 * movement and the confidence of the state.
 */
type LoadState = "loading" | "ready" | "error";

export function CoachOverviewScreen() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [bodyState, setBodyState] = useState<BodyState | null>(null);
  const [sessions, setSessions] = useState<SessionView[]>([]);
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
        setSessions(sessionViews(sessionList));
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
      <div className="flex min-h-[50vh] items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("coach.loading")}</p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={2}
            title={t("coach.loadFailed")}
            description={
              errorMessage && errorMessage !== t("coach.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={load}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  const state = bodyStateView(bodyState);

  return (
    <div className="flex flex-col gap-6" data-testid="coach-overview">
      {aiUnavailable ? (
        <p className="rounded-[var(--radius-card)] border border-line bg-mist px-5 py-4 text-sm text-muted">
          {t("coach.aiUnavailable")}
        </p>
      ) : null}

      {state ? (
        <BodyStateCard
          locale={locale}
          message={copyText(locale, bodyState?.message)}
          state={state}
        />
      ) : (        <FieldCard testId="coach-body-state">
          <FieldTitle>{t("web.coach.overview.stateTitle")}</FieldTitle>
          <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
            {t("coach.noBodyState")}
          </p>
        </FieldCard>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <FieldEyebrow>{t("web.coach.overview.suggestionsTitle")}</FieldEyebrow>
          <p className="text-sm text-muted">
            {t("web.coach.overview.suggestionsHint")}
          </p>
        </div>

        {recommendations.length === 0 ? (
          <FieldCard>
            <p className="text-[1.0625rem] leading-relaxed text-muted">
              {t("coach.noRecommendations")}
            </p>
          </FieldCard>
        ) : (
          <ul className="flex flex-col gap-3">
            {recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                locale={locale}
                recommendation={recommendation}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FieldEyebrow>{t("coach.sessions")}</FieldEyebrow>

          <Link
            className="text-sm font-semibold text-brand"
            data-testid="coach-sessions-link"
            href="/coach/history"
          >
            {t("web.coach.tab.history")}
          </Link>
        </div>

        {sessions.length === 0 ? (
          <FieldCard>
            <p className="text-[1.0625rem] leading-relaxed text-muted">
              {t("coach.noSessions")}
            </p>
          </FieldCard>
        ) : (
          <ul className="flex flex-col gap-3">
            {sessions.slice(0, 5).map((session) => (
              <li key={session.id}>
                <Link
                  className="flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 transition-colors hover:border-brand/40"
                  data-testid="coach-session-row"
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
                      {t("coach.session.minutes", {
                        minutes: session.durationMinutes,
                      })}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * The card of the state of the body.
 *
 * The card shows the readiness as a ring and the four metrics of the state
 * as tiles. A metric that could not be calculated is missing, so a user
 * without data never reads a zero.
 */
function BodyStateCard({
  locale,
  message,
  state,
}: {
  locale: "vi" | "en";
  /** The sentence the engine chose for the state. */
  message: string;
  state: BodyStateView;
}) {
  const { t } = useLocale();

  const number = (value: number): string => formatNumber(locale, value);

  return (
    <FieldCard testId="coach-body-state">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <FieldEyebrow>{t("web.coach.overview.stateTitle")}</FieldEyebrow>
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {message || t("coach.noBodyState")}
          </p>
        </div>

        <span
          className="rounded-full bg-accent px-4 py-2 text-sm font-bold text-accent-ink"
          data-testid="coach-readiness"
        >
          {t(`coach.readiness.${state.readiness}`)}
        </span>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-8">
        <AivoRing
          accessibilityLabel={t("web.coach.overview.readiness")}
          caption={t("web.coach.overview.readiness")}
          color={CHART_COLORS.body}
          label={t("web.coach.overview.readiness")}
          progress={state.readinessProgress}
          size={148}
          strokeWidth={12}
          testId="coach-readiness-ring"
          value={
            state.readinessScore === null
              ? "—"
              : number(Math.round(state.readinessScore))
          }
        />

        <dl
          className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4"
          data-testid="coach-metrics"
        >
          {state.tiles.map((tile) => (
            <FieldTile
              key={tile.id}
              label={t(tileKey(tile.id))}
              testId={`coach-metric-${tile.id}`}
              value={
                tile.value === null
                  ? t("web.coach.overview.missing")
                  : `${number(tile.value)}${
                      tile.id === "confidence" ? "%" : ""
                    }`
              }
            />
          ))}
        </dl>
      </div>

      {/*
        The factors are the reasons the engine gives for the state. They are
        ids, not sentences: the dictionary holds the words, so the card reads
        the same in both languages.
      */}
      {state.factors.length === 0 ? null : (
        <div className="mt-6 flex flex-col gap-2">
          <span className="text-xs font-semibold tracking-wide text-muted">
            {t("web.coach.overview.factors")}
          </span>

          <ul
            className="flex flex-wrap gap-2"
            data-testid="coach-body-state-factors"
          >
            {state.factors.map((factor) => (
              <li
                className="rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-muted"
                key={factor}
              >
                {t(`coach.factor.${factor}` as TranslationKey)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/*
        The nutrition of the day belongs to the state: the engine reads the
        meals of the user to compute how much is left.
      */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FieldTile
          label={t("web.coach.overview.remainingCalories")}
          testId="coach-remaining-calories"
          value={
            state.remainingCalories === null
              ? t("web.coach.overview.missing")
              : `${number(Math.round(state.remainingCalories))} kcal`
          }
        />
        <FieldTile
          label={t("web.coach.overview.remainingProtein")}
          testId="coach-remaining-protein"
          value={
            state.remainingProteinGrams === null
              ? t("web.coach.overview.missing")
              : `${number(Math.round(state.remainingProteinGrams))} g`
          }
        />
      </div>
    </FieldCard>
  );
}

/**
 * One card of a suggestion.
 *
 * The card shows the kind of the suggestion, its title and its reason. An
 * exercise carries its duration and its intensity, because the engine put
 * them in the payload of the suggestion.
 */
function RecommendationCard({
  locale,
  recommendation,
}: {
  locale: "vi" | "en";
  recommendation: CoachRecommendation;
}) {
  const { t } = useLocale();

  const durationMinutes = numberOf(recommendation.payload, "durationMinutes");
  const intensity = numberOf(recommendation.payload, "intensity");

  return (
    <li className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <p className="text-xs font-semibold tracking-wide text-brand/70">
        {t(`coach.type.${recommendation.type}`)}
      </p>
      <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
        {copyText(locale, recommendation.title)}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        {copyText(locale, recommendation.reason)}
      </p>

      {durationMinutes === null && intensity === null ? null : (
        <div className="mt-3 flex flex-wrap gap-2">
          {durationMinutes === null ? null : (
            <span className="rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-muted">
              {t("web.coach.overview.duration", {
                minutes: durationMinutes,
              })}
            </span>
          )}
          {intensity === null ? null : (
            <span className="rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-muted">
              {t("web.coach.overview.intensity", {
                level: intensityLabel(t, intensity),
              })}
            </span>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * The key of the label of a tile of the body state.
 */
function tileKey(
  id: "recovery" | "fatigue" | "quality" | "confidence",
): TranslationKey {
  switch (id) {
    case "recovery":
      return "web.coach.overview.recovery";
    case "fatigue":
      return "web.coach.overview.fatigue";
    case "quality":
      return "web.coach.overview.quality";
    default:
      return "web.coach.overview.confidence";
  }
}

/**
 * A number of the payload of a suggestion.
 *
 * The payload is free data, so a value that is not a number is missing
 * instead of a zero.
 */
function numberOf(
  payload: Record<string, unknown> | null,
  key: string,
): number | null {
  const value = payload?.[key];

  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * The label of the intensity of a suggestion.
 */
function intensityLabel(
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
  intensity: number,
): string {
  if (intensity === 1 || intensity === 2 || intensity === 3) {
    return t(`web.coach.overview.intensity.${intensity}` as TranslationKey);
  }

  return t("web.coach.overview.missingIntensity");
}
