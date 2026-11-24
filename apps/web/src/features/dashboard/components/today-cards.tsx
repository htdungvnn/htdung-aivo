"use client";

import type { ReactNode } from "react";

import { useLocale } from "@/src/features/settings/locale-provider";

import { FieldCard, FieldEyebrow, FieldTitle } from "./field-card";

/**
 * The card of the roadmap of the day.
 *
 * The card shows the streak, the progress of the XP of the day and the
 * missions that are left. Every number comes from the server: the card never
 * awards XP and never decides that a mission is done.
 */
export function TodayRoadmapCard({
  streak,
  earnedXp,
  requiredXp,
  remainingXp,
  missions,
  testId,
}: {
  /** The current streak, in days. */
  streak: number;
  /** The XP the day earned so far. */
  earnedXp: number;
  /** The XP the day needs to reach its goal. */
  requiredXp: number;
  /** The XP that is left, or `null` when the server does not send it. */
  remainingXp: number | null;
  /** The missions of the day, as the server sent them. */
  missions: readonly {
    id: string;
    title: string;
    xp: number;
    done: boolean;
  }[];
  testId?: string;
}) {
  const { t } = useLocale();

  const fill = requiredXp > 0 ? Math.min(1, earnedXp / requiredXp) : 0;

  return (
    <FieldCard testId={testId}>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <FieldEyebrow>{t("web.dashboard.dailyRoadmap")}</FieldEyebrow>

          <p
            className="flex items-baseline gap-2"
            data-testid="dashboard-streak"
          >
            <span className="text-4xl font-extrabold tracking-[-0.03em] text-ink tabular-nums">
              {streak}
            </span>
            <span className="text-sm text-muted">
              {t("web.dashboard.streak", { days: streak })}
            </span>
          </p>
        </div>

        <div className="min-w-[14rem] flex-1 sm:max-w-xs">
          <p className="text-xs font-semibold tracking-wide text-brand uppercase">
            {t("web.dashboard.missionsToday")}
          </p>

          <p
            className="mt-2 text-2xl font-bold tracking-[-0.02em] text-ink tabular-nums"
            data-testid="dashboard-xp-progress"
          >
            {t("web.dashboard.xpProgress", {
              earned: earnedXp,
              required: requiredXp,
            })}
          </p>

          <div
            aria-label={t("web.dashboard.xpProgress", {
              earned: earnedXp,
              required: requiredXp,
            })}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.round(fill * 100)}
            className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-alt"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-brand-surface"
              style={{ width: `${fill * 100}%` }}
            />
          </div>

          {remainingXp !== null && remainingXp > 0 ? (
            <p className="mt-3 text-sm text-muted">
              {t("web.dashboard.xpRemaining", { xp: remainingXp })}
            </p>
          ) : null}
        </div>
      </div>

      {missions.length === 0 ? null : (
        <ul className="mt-6 flex flex-col gap-1" data-testid="dashboard-missions">
          {missions.map((mission) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0"
              key={mission.id}
            >
              <span className="flex min-w-0 items-baseline gap-3">
                <span
                  aria-hidden="true"
                  className={mission.done ? "text-brand" : "text-muted/60"}
                >
                  {mission.done ? "✓" : "○"}
                </span>
                <span
                  className={
                    mission.done
                      ? "text-[1.0625rem] text-muted line-through"
                      : "text-[1.0625rem] font-medium text-ink"
                  }
                >
                  {mission.title}
                </span>
              </span>

              <span className="text-sm font-semibold text-brand">
                {t("web.dashboard.missionXp", { xp: mission.xp })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </FieldCard>
  );
}

/**
 * The card of the coach.
 *
 * The card shows the brief of the day and the way to ask the coach. The
 * brief is written by the dictionary, in the language of the visitor, from
 * the kind of statement the server sent.
 */
export function TodayCopilotCard({
  brief,
  question,
  href,
  testId,
}: {
  /** The statements of the brief, already written. */
  brief: readonly string[];
  /** The example question the card offers. */
  question: string;
  /** The address the question opens. */
  href: string;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <FieldCard testId={testId}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <FieldEyebrow>{t("web.dashboard.aiHelper")}</FieldEyebrow>

        <span className="inline-flex items-center gap-2 rounded-full bg-surface-alt px-3 py-1 text-[0.6875rem] font-semibold text-muted">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand" />
          {t("web.dashboard.aiRealtime")}
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-4">
        <FieldTitle>{t("web.dashboard.aiDiagnosis")}</FieldTitle>

        {brief.length === 0 ? (
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("dashboard.insights.empty")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {brief.map((sentence, index) => (
              <li
                className="text-[1.0625rem] leading-relaxed text-ink"
                data-testid="dashboard-brief-item"
                key={`${index}-${sentence}`}
              >
                {sentence}
              </li>
            ))}
          </ul>
        )}
      </div>

      <a
        className="mt-6 flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-mist"
        data-testid="dashboard-ask-coach"
        href={href}
      >
        <span>{t("web.dashboard.aiAsk", { question })}</span>
        <span aria-hidden="true" className="text-brand">
          →
        </span>
      </a>
    </FieldCard>
  );
}

/**
 * The card of the biometrics of the day.
 *
 * The card shows the day against its targets: the energy that is left, the
 * balance of the nutrition, the training of the day and the measurements of
 * the body.
 */
export function TodayBiometricsCard({
  children,
  updatedAt,
  testId,
}: {
  children: ReactNode;
  /** The moment the numbers were calculated, already formatted. */
  updatedAt?: string;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <FieldCard testId={testId}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FieldTitle>{t("web.dashboard.bioTitle")}</FieldTitle>

        {updatedAt ? (
          <span className="text-xs font-medium text-muted">
            {t("web.dashboard.updating", { time: updatedAt })}
          </span>
        ) : null}
      </div>

      <div className="mt-5">{children}</div>
    </FieldCard>
  );
}

/**
 * The card of the score.
 *
 * The score is a coaching score, never a health measurement. The components
 * that shaped it are listed next to it, so the user sees why the number is
 * what it is.
 */
export function TodayScoreCard({
  score,
  components,
  hint,
  testId,
}: {
  /** The score of the day, or `null` when it could not be calculated. */
  score: number | null;
  /** The components of the score, already named and formatted. */
  components: readonly {
    id: string;
    name: string;
    progress: number | null;
    valueText: string;
    accessibilityLabel: string;
    color?: string;
  }[];
  /** The sentence that explains the score. */
  hint: string;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <FieldCard testId={testId}>
      <FieldEyebrow>{t("web.dashboard.scoreEyebrow")}</FieldEyebrow>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <FieldTitle>{t("web.dashboard.scoreTitle")}</FieldTitle>

        <p className="flex items-baseline gap-2">
          <span className="text-4xl font-extrabold tracking-[-0.03em] text-brand tabular-nums">
            {score === null ? "—" : score}
          </span>
          <span className="text-sm text-muted">/ 100</span>
        </p>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted">{hint}</p>

      {components.length === 0 ? null : (
        <div className="mt-5 flex flex-col gap-3">
          {components.map((component) => {
            const fill =
              component.progress === null
                ? null
                : Math.max(0, Math.min(1, component.progress));

            return (
              <div
                aria-label={component.accessibilityLabel}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={fill === null ? undefined : Math.round(fill * 100)}
                className="flex flex-col gap-1.5"
                data-testid={`dashboard-score-components-${component.id}`}
                key={component.id}
                role="progressbar"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold text-ink">
                    {component.name}
                  </span>
                  <span className="text-xs text-muted">
                    {component.valueText}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                  {fill !== null && fill > 0 ? (
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${fill * 100}%`,
                        background:
                          component.color ?? "var(--aivo-chart-consistency)",
                      }}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </FieldCard>
  );
}

/**
 * The card of the summary of the week.
 *
 * The card names the three movements of the week: how often the user
 * trained, how often the protein target was reached and how far the intake
 * of the day is from the ideal deficit.
 *
 * Every number comes from the server. A number the server did not send
 * stays missing instead of being shown as a zero.
 */
export function TodaySummaryCard({
  frequency,
  protein,
  calories,
  testId,
}: {
  /** How often the user trained, and how it compares to the week before. */
  frequency: { current: number; previous: number | null } | null;
  /** The share of the tracked days that reached the protein target. */
  protein: number | null;
  /** The calories that are still missing today. */
  calories: number | null;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <FieldCard testId={testId}>
      <FieldEyebrow>{t("web.dashboard.summaryEyebrow")}</FieldEyebrow>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <FieldTitle>{t("web.dashboard.summaryTitle")}</FieldTitle>

        <span className="rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-muted">
          {t("web.dashboard.currentWeek")}
        </span>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        <SummaryEntry
          label={t("web.dashboard.insightFrequency")}
          testId="dashboard-summary-frequency"
          value={
            frequency
              ? t("web.dashboard.insightFrequencyBody", {
                  current: frequency.current,
                  previous: frequency.previous ?? 0,
                  direction:
                    frequency.previous !== null &&
                    frequency.current > frequency.previous
                      ? t("web.dashboard.insightFrequencyUp")
                      : t("web.dashboard.insightFrequencyDown"),
                })
              : t("dashboard.missing")
          }
        />

        <SummaryEntry
          label={t("web.dashboard.insightProtein")}
          testId="dashboard-summary-protein"
          value={
            protein === null
              ? t("dashboard.missing")
              : t("web.dashboard.insightProteinBody", {
                  current: Math.round(protein * 100),
                })
          }
        />

        <SummaryEntry
          label={t("web.dashboard.insightCalories")}
          testId="dashboard-summary-calories"
          value={
            calories === null
              ? t("dashboard.missing")
              : t("web.dashboard.insightCaloriesBody", { current: calories })
          }
        />
      </dl>
    </FieldCard>
  );
}

/**
 * One entry of the summary of the week.
 */
function SummaryEntry({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div
      className="flex flex-col gap-2 rounded-[var(--radius-card)] bg-surface-alt px-4 py-3"
      data-testid={testId}
    >
      <dt className="text-xs font-semibold tracking-wide text-brand uppercase">
        {label}
      </dt>
      <dd className="text-sm leading-relaxed text-ink">{value}</dd>
    </div>
  );
}
