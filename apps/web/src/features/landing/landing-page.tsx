"use client";

import { AiCoachSection } from "./components/ai-coach-section";
import { FinalCta } from "./components/final-cta";
import { Footer } from "./components/footer";
import { Hero } from "./components/hero";
import { HowItWorks } from "./components/how-it-works";
import { LandingAuthProvider } from "./components/landing-auth-provider";
import { Navbar } from "./components/navbar";
import { NutritionTrainingSection } from "./components/nutrition-training-section";
import { PersonalizationSection } from "./components/personalization-section";
import { PricingSection } from "./components/pricing-section";
import { ProgressSection } from "./components/progress-section";
import { VietnamFirstSection } from "./components/vietnam-first-section";
import { useEffect } from "react";

import { captureReferralCode } from "@/src/features/billing/referral-storage";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The AIVO landing page.
 *
 * The page tells one story in order: what AIVO is, how it works, what the AI
 * coach does, how nutrition and training stay connected, what progress looks
 * like, why the plan is personal, and finally the single action to take.
 */
export function LandingPage() {
  const { t } = useLocale();

  // A friend who opens an invite link keeps the code until the onboarding.
  useEffect(() => {
    captureReferralCode(window.location.search);
  }, []);

  return (
    <LandingAuthProvider>
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-brand-surface focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
        href="#main"
      >
        {t("a11y.skipToContent")}
      </a>

      <Navbar />

      <main id="main">
        <Hero />
        <HowItWorks />
        <AiCoachSection />
        <NutritionTrainingSection />
        {/*
          The pricing follows the three sections that show the value, so a
          visitor on a phone meets it after about five screens instead of
          eleven. The sections after it confirm the choice.
        */}
        <PricingSection />
        <ProgressSection />
        <PersonalizationSection />
        <VietnamFirstSection />
        <FinalCta />
      </main>

      <Footer />
    </LandingAuthProvider>
  );
}
