"use client";

import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The product preview.
 *
 * These are not screenshots: every number and label is real text in the
 * document, so the mockups stay readable by a screen reader and legible when
 * the images or the network fail.
 */

function TrendLine({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      preserveAspectRatio="none"
      viewBox="0 0 220 76"
    >
      <path
        className="aivo-draw"
        d="M4 66 C 30 60, 44 44, 66 40 S 104 34, 122 24 S 164 10, 216 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
      />
    </svg>
  );
}

/**
 * The daily plan card: what AIVO asks the visitor to do today.
 */
function TodayPlanCard() {
  const { locale, t } = useLocale();

  return (
    <div className="w-full rounded-[var(--radius-panel)] border border-line/70 bg-surface p-6 shadow-[var(--shadow-panel)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.8125rem] font-semibold text-brand/70">
            {t("landing.today")}
          </p>
          <p className="mt-1 text-xl font-bold tracking-[-0.02em] text-ink">
            {t("landing.goodMorning")}
          </p>
        </div>
        <span className="rounded-full bg-mist px-2.5 py-1 text-[0.6875rem] font-semibold text-brand">
          {t("landing.day12")}
        </span>
      </div>

      <p className="mt-6 text-[0.8125rem] font-semibold text-brand/70">
        {t("landing.todaysPlan")}
      </p>

      <dl className="mt-3.5 space-y-3 text-[0.9375rem]">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted">{t("landing.nutrition")}</dt>
          <dd className="font-semibold text-ink tabular-nums">
            {formatNumber(locale, 1840)} kcal
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted">{t("landing.movement")}</dt>
          <dd className="font-semibold text-ink tabular-nums">
            {formatNumber(locale, 8240)} steps
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted">{t("landing.training")}</dt>
          <dd className="font-semibold text-ink">{t("landing.upperBody")}</dd>
        </div>
      </dl>

      <div className="mt-6">
        <div className="flex items-center justify-between text-[0.8125rem]">
          <span className="font-medium text-ink">
            {t("landing.completedOf", { completed: 3, total: 5 })}
          </span>
          <span className="text-muted tabular-nums">60%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-mist">
          <div className="h-full w-3/5 rounded-full bg-brand" />
        </div>
      </div>
    </div>
  );
}

/**
 * The coach card: AIVO explaining what it changed and why.
 */
function CoachCard() {
  const { t } = useLocale();

  return (
    <div className="w-full rounded-[var(--radius-card)] border border-line/70 bg-surface p-5 shadow-[var(--shadow-lift)]">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-[var(--radius-control)] bg-brand">
          <svg
            aria-hidden="true"
            fill="none"
            height="13"
            viewBox="0 0 18 18"
            width="13"
          >
            <path
              d="M3.5 12.5c2.6 0 3.4-3.4 5.2-4.9 1.5-1.2 3.4-1.3 5.3-1.4"
              stroke="var(--color-on-brand)"
              strokeLinecap="round"
              strokeWidth="2"
            />
            <circle cx="3.5" cy="12.5" fill="var(--color-on-brand)" r="1.6" />
            <circle cx="14" cy="6.2" fill="var(--color-on-brand)" r="1.6" />
          </svg>
        </span>
        <p className="text-[0.8125rem] font-semibold text-brand/70">
          {t("landing.aiCoachCard")}
        </p>
      </div>
      <p className="mt-3 text-[0.9375rem] leading-[1.6] font-medium text-ink">
        {t("landing.aiCoachCardBody")}
      </p>
      <div className="mt-4 flex items-center gap-2 text-[0.8125rem] font-semibold text-brand">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        {t("landing.planAdjusted")}
      </div>
    </div>
  );
}

/**
 * The progress card: the trend AIVO reads back to the visitor.
 */
function ProgressCard() {
  const { t } = useLocale();

  return (
    <div className="w-full rounded-[var(--radius-card)] border border-white/12 bg-brand-deep p-5 text-white shadow-[var(--shadow-panel)]">
      <p className="text-[0.8125rem] font-semibold text-white/60">
        {t("landing.weeklyProgress")}
      </p>
      <TrendLine className="mt-3 h-16 w-full text-accent" />
      <div className="mt-2 flex items-baseline justify-between">
        <span className="text-[0.9375rem] font-semibold">
          {t("landing.consistency")}
        </span>
        <span className="text-sm font-bold text-accent tabular-nums">+12%</span>
      </div>
    </div>
  );
}

/**
 * The hero visual.
 *
 * The three cards are staggered so the eye reads them in the order of the
 * product loop: receive signals → understand progress → adjust the plan.
 * On wide screens the two smaller cards overlap the main one, which keeps
 * the composition tight instead of letting it become a row of tiles.
 */
export function ProductPreview() {
  return (
    <div className="relative" data-testid="product-preview">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 -z-10 rounded-[var(--radius-hero)] bg-[radial-gradient(60%_60%_at_50%_35%,rgba(127,227,176,0.22),transparent_70%)]"
      />

      <div className="relative mx-auto w-full max-w-[30rem] lg:max-w-[34rem]">
        <div className="aivo-rise">
          <TodayPlanCard />
        </div>

        <div className="relative mt-4 grid gap-4 sm:grid-cols-2 lg:-mt-24 lg:ml-14 lg:grid-cols-2 lg:gap-5">
          <div className="aivo-rise" style={{ animationDelay: "120ms" }}>
            <CoachCard />
          </div>
          <div className="aivo-rise" style={{ animationDelay: "240ms" }}>
            <ProgressCard />
          </div>
        </div>
      </div>
    </div>
  );
}
