"use client";

import { useEffect, useState } from "react";

import { getBillingPlans } from "@/src/features/billing/api";
import { useLocale } from "@/src/features/settings/locale-provider";

import { PrimaryCta } from "./cta-link";
import { GlassCard } from "./landing-primitives";
import { useLandingAuth } from "./landing-auth-provider";
import { Container } from "./section";

/**
 * The trial line under the call to action.
 *
 * The number of days comes from the public catalogue, so the promise never
 * drifts from what the server grants. While the catalogue is unknown, or
 * when the visitor is already signed in, the line is not shown: a line
 * without its number, or a trial offered to an existing account, would be a
 * promise the page cannot keep.
 */
function HeroTrialNote() {
  const { t } = useLocale();
  const { state } = useLandingAuth();
  const [trialDays, setTrialDays] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    void getBillingPlans()
      .then((response) => {
        const days =
          response.plans.find((plan) => plan.trialDays > 0)?.trialDays ?? null;
        if (active) {
          setTrialDays(days);
        }
      })
      .catch(() => {
        // The line is optional: without the catalogue it stays hidden.
      });

    return () => {
      active = false;
    };
  }, []);

  if (trialDays === null || state === "authenticated") {
    return null;
  }

  return (
    <p
      className="flex items-center gap-2 pt-1 text-xs text-slate-400"
      data-testid="hero-trial"
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-mint-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          d="M5 13l4 4L19 7"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />
      </svg>
      <span>{t("landing.heroTrial", { days: trialDays })}</span>
    </p>
  );
}

/**
 * The floating card of the plan of the day.
 *
 * The card shows the numbers of a day of the sample week: the calories of
 * the target, the steps and the minutes. The numbers are the same ones the
 * product preview of the page uses, so the page never tells two different
 * stories about the same day.
 */
function TodayCard() {
  const { t } = useLocale();

  return (
    <GlassCard className="absolute -top-2 right-0 z-20 w-52 border-forest-600/80 p-4 shadow-2xl sm:-right-4 sm:w-60 sm:p-5">
      <p className="mb-2 text-[0.6875rem] font-medium tracking-wider text-slate-400 uppercase">
        {t("landing.todaysPlan")}
      </p>
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-mint-500 bg-forest-900/60 shadow-inner">
          <div className="text-center">
            <span className="block text-sm leading-none font-extrabold text-white tabular-nums">
              1.840
            </span>
            <span className="mt-0.5 block text-[0.5625rem] leading-tight font-medium text-slate-400">
              kcal
            </span>
          </div>
        </div>
        <div className="space-y-1.5 text-xs">
          <p className="flex items-center gap-1.5 text-slate-300">
            <span aria-hidden="true" className="text-sm text-mint-400">
              🚶
            </span>
            <span className="font-bold text-white tabular-nums">8.240</span>{" "}
            {t("landing.stepsUnit")}
          </p>
          <p className="flex items-center gap-1.5 text-slate-300">
            <span aria-hidden="true" className="text-sm text-mint-400">
              ⏱
            </span>
            <span className="font-bold text-white tabular-nums">30</span>{" "}
            {t("landing.minutesUnit")}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}

/**
 * The floating card of the coach.
 *
 * The card shows the one line the coach says today: it adjusted the plan
 * because the user is tired. It is the promise of the page in one sentence.
 */
function CoachCard() {
  const { t } = useLocale();

  return (
    <GlassCard className="absolute bottom-10 -left-3 z-20 flex max-w-[17rem] items-center gap-3 border-forest-500 p-3.5 shadow-xl sm:-left-6 sm:max-w-xs sm:p-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-mint-500/30 bg-mint-500/20 text-mint-400">
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            d="M13 10V3L4 14h7v7l9-11h-7z"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />
        </svg>
      </span>
      <p className="text-xs leading-snug font-medium text-slate-200">
        {t("landing.heroCoachLine")}
      </p>
    </GlassCard>
  );
}

/**
 * The hero.
 *
 * The promise of the product is the headline, and the mockup next to it
 * shows that the promise is a real, working surface: the plan of the day,
 * the numbers of the day and the coach that adjusts them.
 */
export function Hero() {
  const { t } = useLocale();

  return (
    <section className="relative overflow-hidden border-b border-forest-800 bg-forest-900 pt-12 pb-20 md:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -z-10 h-[380px] w-[650px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint-500/10 blur-[130px]"
      />

      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-6 lg:col-span-6">
            <p className="aivo-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold tracking-wide text-mint-400 uppercase">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint-400"
              />
              {t("landing.eyebrow")}
            </p>

            <h1 className="text-4xl leading-[1.15] font-black tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              {t("landing.headlineLine1")}
              <br />
              {t("landing.headlineLine2")}{" "}
              <span className="text-mint-400 underline decoration-mint-500/50 decoration-2 decoration-wavy underline-offset-8">
                {t("landing.headlineLine3")}
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed font-normal text-slate-300 sm:text-lg">
              {t("landing.subtitle")}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <PrimaryCta
                className="inline-flex items-center justify-center rounded-full bg-mint-500 px-6 py-3.5 text-sm font-bold tracking-wide text-forest-900 shadow-lg shadow-mint-500/25 transition-all hover:bg-mint-400 hover:shadow-mint-500/40"
                testId="hero-primary-cta"
              />
              <a
                className="inline-flex items-center justify-center gap-2 rounded-full border border-forest-600 bg-forest-800 px-6 py-3.5 text-sm font-semibold text-slate-200 transition-all hover:border-slate-400 hover:bg-forest-750"
                href="#how-it-works"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 text-mint-400"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
                {t("landing.seeHowItWorks")}
              </a>
            </div>

            <HeroTrialNote />
          </div>

          <div className="relative lg:col-span-6">
            <div className="relative mx-auto max-w-md sm:max-w-lg lg:max-w-none">
              <div className="relative aspect-[4/4.8] overflow-hidden rounded-[var(--radius-panel)] border border-forest-600 shadow-2xl">
                {/* The photo is a stock image of a person training. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt={t("landing.heroImageAlt")}
                  className="h-full w-full object-cover object-top brightness-95"
                  src="/landing/hero-woman.jpg"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-transparent opacity-85" />
                <p className="absolute right-4 bottom-3 text-[0.625rem] text-slate-400 italic">
                  {t("landing.heroImageCaption")}
                </p>
              </div>

              <TodayCard />
              <CoachCard />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
