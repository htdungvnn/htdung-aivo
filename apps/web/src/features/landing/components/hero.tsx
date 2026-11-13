"use client";

import { PrimaryCta } from "./cta-link";
import { ProductPreview } from "./product-preview";
import { Container, Eyebrow } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The hero.
 *
 * The headline is the promise of the product in three lines, and the product
 * preview next to it shows that the promise is a real, working surface.
 */
export function Hero() {
  const { t } = useLocale();

  return (
    <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 lg:pt-24 lg:pb-28">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="max-w-[36rem]">
            <Eyebrow>{t("landing.eyebrow")}</Eyebrow>

            <h1 className="aivo-headline mt-5 text-[2.5rem] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink sm:text-[3.25rem] lg:text-[4.25rem]">
              {t("landing.headlineLine1")}
              <br />
              {t("landing.headlineLine2")}
              <br />
              {t("landing.headlineLine3")}
            </h1>

            <p className="aivo-copy mt-6 max-w-[34rem] text-[1.0625rem] leading-[1.7] text-muted sm:text-[1.125rem]">
              {t("landing.subtitle")}
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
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
          </div>

          <div className="lg:justify-self-end">
            <ProductPreview />
          </div>
        </div>
      </Container>
    </section>
  );
}
