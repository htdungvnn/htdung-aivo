"use client";

import { useEffect, useState } from "react";

import { getBillingPlans } from "@/src/features/billing/api";
import { useLocale } from "@/src/features/settings/locale-provider";

import { PrimaryCta } from "./cta-link";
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
      className="flex items-center gap-2 pt-1 text-xs text-[#aaaaaa]"
      data-testid="hero-trial"
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-utility-success"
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
      <span>{t("landing.cleanTrialNote", { days: trialDays })}</span>
    </p>
  );
}

/**
 * The preview of the product.
 *
 * The card shows the numbers of a day of the sample week: the calories of
 * the target, the macros and the streak. Every number is an example, so the
 * card says so: the page never presents an illustration as a measurement.
 */
function ProductPreview() {
  const { t } = useLocale();

  const macros = [
    { label: t("landing.protein"), value: "112 g", share: 62 },
    { label: t("landing.carbs"), value: "210 g", share: 48 },
    { label: t("landing.fat"), value: "58 g", share: 31 },
  ];

  return (
    <div className="w-full max-w-[460px] rounded-[var(--radius-panel)] border border-utility-highest bg-utility-lowest/85 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-utility-highest bg-utility-container px-3 py-1.5 text-[0.6875rem] font-bold text-white">
          <span aria-hidden="true" className="text-ember-400">
            ●
          </span>
          {t("landing.todaysPlan")}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-utility-highest bg-utility-container px-3 py-1.5 text-[0.6875rem] font-bold text-white">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember-500"
          />
          {t("landing.todaysPlan")}
        </span>
      </div>

      <div className="rounded-[var(--radius-card)] border border-utility-highest bg-utility-low p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[0.6875rem] font-bold tracking-[0.14em] text-[#aaaaaa] uppercase">
              {t("landing.caloriesPerDay")}
            </p>
            <p className="mt-1 text-3xl leading-none font-black tracking-[-0.03em] text-white tabular-nums">
              1.840
              <span className="ml-1.5 text-sm font-semibold text-[#aaaaaa]">
                kcal
              </span>
            </p>
          </div>
          <div
            aria-hidden="true"
            className="grid h-20 w-20 place-items-center rounded-full border-[6px] border-ember-500"
          >
            <span className="text-center">
              <span className="block text-sm leading-none font-extrabold text-white tabular-nums">
                72%
              </span>
              <span className="mt-0.5 block text-[0.5625rem] leading-tight font-semibold text-[#aaaaaa]">
                {t("landing.caloriesPerDay")}
              </span>
            </span>
          </div>
        </div>

        <ul className="mt-5 space-y-3">
          {macros.map((macro) => (
            <li key={macro.label}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
                <span className="text-[#aaaaaa]">{macro.label}</span>
                <span className="font-bold text-white tabular-nums">
                  {macro.value}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-1.5 w-full overflow-hidden rounded-full bg-utility-high"
              >
                <div
                  className="h-full rounded-full bg-ember-500"
                  style={{ width: `${macro.share}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-[var(--radius-card)] border border-utility-highest bg-utility-low p-4">
        <p className="mb-2 text-[0.6875rem] font-bold tracking-[0.14em] text-[#aaaaaa] uppercase">
          {t("landing.aiCoachCard")}
        </p>
        <p className="text-sm leading-snug font-medium text-white">
          {t("landing.aiCoachCardBody")}
        </p>
      </div>

      <p className="mt-3 text-[0.625rem] text-[#636565]">
        {t("landing.cleanHeroPreviewNote")}
      </p>
    </div>
  );
}

/**
 * The hero.
 *
 * The promise of the product is the headline, and the preview next to it
 * shows that the promise is a real, working surface: the plan of the day,
 * the macros of the day and the coach that adjusts them.
 */
export function Hero() {
  const { t } = useLocale();

  return (
    <section className="relative overflow-hidden border-b border-utility-highest bg-utility-lowest py-16 lg:py-24">
      {/*
        The photo of the hero sits behind the content, under two washes: one
        that darkens it from the left, where the text is, and one that fades
        it into the field at the bottom.
      */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(15,15,15,0.94) 0%, rgba(15,15,15,0.82) 45%, rgba(15,15,15,0.65) 100%), linear-gradient(to top, rgb(15,15,15) 0%, rgba(15,15,15,0.3) 50%, rgba(15,15,15,0.8) 100%), url('/landing-clean/hero-gym.jpg')",
        }}
      />

      <Container className="relative">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <p className="inline-flex w-fit items-center gap-2 rounded-full border border-utility-highest bg-utility-container px-3 py-1">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-ember-500"
              />
              <span className="text-[0.6875rem] font-semibold text-[#c4c7c8]">
                {t("landing.cleanEyebrow")}
              </span>
            </p>

            <h1 className="text-[2rem] leading-[1.15] font-bold tracking-tight text-white sm:text-[2.75rem] lg:text-[3rem] lg:leading-[1.2]">
              {t("landing.cleanHeadlineLine1")}
              <br className="hidden sm:inline" />
              <span className="text-ember-400">
                {t("landing.cleanHeadlineLine2")}
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed font-normal text-[#c4c7c8] sm:text-lg">
              {t("landing.cleanSubtitle")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <PrimaryCta
                className="inline-flex items-center justify-center rounded-[var(--radius-control)] bg-ember-500 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-ember-400"
                label={t("landing.cleanPrimaryCta")}
                testId="hero-primary-cta"
              />
              <a
                className="inline-flex items-center justify-center rounded-[var(--radius-control)] border border-utility-highest bg-utility-container px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-utility-high"
                href="#pricing"
              >
                {t("landing.cleanSecondaryCta")}
              </a>
            </div>

            <HeroTrialNote />
          </div>

          <div className="flex justify-center lg:col-span-5">
            <ProductPreview />
          </div>
        </div>
      </Container>
    </section>
  );
}
