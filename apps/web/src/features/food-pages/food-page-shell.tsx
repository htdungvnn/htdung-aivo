import Link from "next/link";
import type { ReactNode } from "react";

import { t } from "@aivo/i18n";

import { Footer } from "@/src/features/landing/components/footer";
import { Logo } from "@/src/features/landing/components/logo";
import { Container } from "@/src/features/landing/components/section";

import { FOOD_PAGE_LOCALE } from "./locale";

/**
 * The frame of the public calorie pages.
 *
 * The pages are read by a visitor who arrived from a search engine, so the
 * frame keeps one action in sight: starting AIVO for free. The footer is the
 * footer of the landing page, with its anchors pointed at the home page.
 */
export function FoodPageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-canvas">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link
            className="flex items-center gap-2.5 text-[1.0625rem] font-extrabold tracking-[-0.02em] text-brand"
            href="/"
          >
            <Logo />
            AIVO
          </Link>

          <Link
            className="inline-flex min-h-11 items-center rounded-full bg-brand-surface px-5 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-brand-hover"
            data-testid="food-page-header-cta"
            href="/login"
          >
            {t(FOOD_PAGE_LOCALE, "nav.startFree")}
          </Link>
        </Container>
      </header>

      <main className="bg-canvas py-10 sm:py-14" id="main">
        <Container className="max-w-[960px]">{children}</Container>
      </main>

      <Footer anchorBase="/" />
    </>
  );
}

/**
 * The call to action at the end of a calorie page.
 */
export function FoodPageCta() {
  return (
    <section
      aria-labelledby="food-page-cta-heading"
      className="mt-12 rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-8"
    >
      <h2
        className="text-[1.5rem] leading-[1.2] font-extrabold tracking-[-0.02em] text-ink"
        id="food-page-cta-heading"
      >
        {t(FOOD_PAGE_LOCALE, "foodPage.ctaHeading")}
      </h2>
      <p className="mt-3 max-w-[52ch] text-[1.0625rem] leading-[1.7] text-muted">
        {t(FOOD_PAGE_LOCALE, "foodPage.ctaBody")}
      </p>
      <Link
        className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brand-surface px-7 py-3.5 text-base font-semibold text-white transition-colors hover:bg-brand-hover"
        data-testid="food-page-cta"
        href="/login"
      >
        {t(FOOD_PAGE_LOCALE, "nav.startFree")}
      </Link>
    </section>
  );
}
