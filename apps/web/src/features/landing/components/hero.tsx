"use client";

import { useEffect, useState } from "react";

import { getBillingPlans } from "@/src/features/billing/api";
import { useLocale } from "@/src/features/settings/locale-provider";

import { PrimaryCta } from "./cta-link";
import { useLandingAuth } from "./landing-auth-provider";
import { ProductPreview } from "./product-preview";
import { Container, Eyebrow } from "./section";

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
    <p className="mt-4 text-[0.9375rem] text-muted" data-testid="hero-trial">
      {t("landing.heroTrial", { days: trialDays })}
    </p>
  );
}

/**
 * The hero.
 *
 * The headline is the promise of the product in three lines, and the product
 * preview next to it shows that the promise is a real, working surface.
 */
export function Hero() {
  const { t } = useLocale();

  return (
    <section className="relative overflow-hidden pt-8 pb-14 sm:pt-16 lg:pt-24 lg:pb-28">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="max-w-[36rem]">
            <Eyebrow>{t("landing.eyebrow")}</Eyebrow>

            {/* 2.25rem keeps the promise on its three lines on a 390px phone. */}
            <h1 className="aivo-headline mt-4 text-[2.25rem] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink sm:text-[3.25rem] lg:text-[4.25rem]">
              {t("landing.headlineLine1")}
              <br />
              {t("landing.headlineLine2")}
              <br />
              {t("landing.headlineLine3")}
            </h1>

            <p className="aivo-copy mt-5 max-w-[34rem] text-[1.0625rem] leading-[1.7] text-muted sm:text-[1.125rem]">
              {t("landing.subtitle")}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <PrimaryCta
                className="rounded-full bg-brand-surface px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover"
                testId="hero-primary-cta"
              />
              <a
                className="rounded-full border border-line bg-surface px-7 py-4 text-center text-base font-semibold text-brand transition-colors hover:border-brand/40 hover:bg-mist"
                href="#how-it-works"
              >
                {t("landing.seeHowItWorks")}
              </a>
            </div>

            <HeroTrialNote />
          </div>

          <div className="lg:justify-self-end">
            <ProductPreview />
          </div>
        </div>
      </Container>
    </section>
  );
}
