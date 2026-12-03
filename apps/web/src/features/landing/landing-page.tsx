"use client";

import { useEffect } from "react";

import { captureReferralCode } from "@/src/features/billing/referral-storage";
import { useLocale } from "@/src/features/settings/locale-provider";

import { DifferencesSection } from "./components/differences-section";
import { DownloadBanner } from "./components/download-banner";
import { Footer } from "./components/footer";
import { Hero } from "./components/hero";
import { LandingAuthProvider } from "./components/landing-auth-provider";
import { MetricsBar } from "./components/metrics-bar";
import { Navbar } from "./components/navbar";
import { PricingSection } from "./components/pricing-section";
import { ShowcaseSection } from "./components/showcase-section";

/**
 * The AIVO landing page.
 *
 * The page follows the Clean Utility design: a neutral dark field, one
 * orange accent that marks the action of a screen, and a sequence of
 * sections that each answer one question a visitor has.
 *
 * The order of the sections is the order of the navigation: a link of the
 * menu bar points at a section, and the section it points at is the next one
 * the visitor reads.
 */
export function LandingPage() {
  const { t } = useLocale();

  // A friend who opens an invite link keeps the code until the onboarding.
  useEffect(() => {
    captureReferralCode(window.location.search);
  }, []);

  return (
    <LandingAuthProvider>
      <div className="bg-utility-lowest">
        <a
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-ember-500 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
          href="#main"
        >
          {t("a11y.skipToContent")}
        </a>

        <Navbar />

        <main id="main">
          <Hero />
          <MetricsBar />
          <DifferencesSection />
          <ShowcaseSection />
          <PricingSection />
          <DownloadBanner />
        </main>

        <Footer />
      </div>
    </LandingAuthProvider>
  );
}
