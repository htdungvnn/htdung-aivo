"use client";

import { Reveal } from "./reveal";
import { PrimaryCta, SignInCta } from "./cta-link";
import { Container } from "./section";
import { GlassCard } from "./landing-primitives";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The final call to action.
 *
 * It stays deliberately plain: no second product screenshot, no extra
 * promises. The band is the loudest moment on the page and it is spent on a
 * single decision.
 */
export function FinalCta() {
  const { t } = useLocale();

  return (
    <section className="relative overflow-hidden border-b border-forest-800 bg-forest-850 py-16">
      <Container>
        <Reveal>
          <GlassCard className="relative flex flex-col items-center justify-between gap-8 overflow-hidden border-forest-700 p-8 sm:p-12 md:flex-row">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-mint-500/10 blur-3xl"
            />
            <div className="space-y-2 text-center md:text-left">
              <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                {t("landing.finalCtaHeading")}
              </h2>
              <p className="text-base text-slate-300">
                {t("landing.finalCtaBody")}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <PrimaryCta
                className="rounded-full bg-mint-500 px-7 py-3.5 text-sm font-bold text-forest-900 shadow-lg shadow-mint-500/25 transition hover:bg-mint-400"
                testId="final-cta-primary"
              />
              <SignInCta className="rounded-full border border-forest-600 bg-forest-800 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-forest-700" />
            </div>
          </GlassCard>
        </Reveal>
      </Container>
    </section>
  );
}
