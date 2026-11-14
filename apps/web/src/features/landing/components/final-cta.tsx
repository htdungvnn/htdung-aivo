"use client";

import { Reveal } from "./reveal";
import { PrimaryCta, SignInCta } from "./cta-link";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The final call to action.
 *
 * It stays deliberately plain: no second product screenshot, no extra
 * promises. The accent background is the loudest moment on the page and it is
 * spent on a single decision.
 */
export function FinalCta() {
  const { t } = useLocale();

  return (
    <section className="bg-accent py-16 lg:py-24">
      <Container>
        <Reveal>
          <div className="mx-auto max-w-[46rem] text-center">
            <h2 className="aivo-headline text-[2.25rem] leading-[1.05] font-extrabold tracking-[-0.04em] text-accent-ink sm:text-[3rem] lg:text-[3.5rem]">
              {t("landing.finalCtaHeading")}
            </h2>
            <p className="aivo-copy mx-auto mt-5 max-w-[42ch] text-[1.0625rem] leading-[1.7] text-accent-ink/75">
              {t("landing.finalCtaBody")}
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <PrimaryCta
                className="w-full rounded-full bg-brand-deep px-8 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover sm:w-auto"
                testId="final-cta-primary"
              />
              <SignInCta className="w-full rounded-full border border-accent-ink/60 px-8 py-4 text-center text-base font-semibold text-accent-ink transition-colors hover:bg-accent-ink/10 sm:w-auto" />
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
