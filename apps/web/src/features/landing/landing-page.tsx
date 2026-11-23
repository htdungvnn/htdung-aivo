"use client";

import { AiCoachSection } from "./components/ai-coach-section";
import { DayExplorer } from "./components/day-explorer";
import { FeaturesSection } from "./components/features-section";
import { FinalCta } from "./components/final-cta";
import { Footer } from "./components/footer";
import { Hero } from "./components/hero";
import { HowItWorks } from "./components/how-it-works";
import { LandingAuthProvider } from "./components/landing-auth-provider";
import { Navbar } from "./components/navbar";
import { PersonalizationSection } from "./components/personalization-section";
import { PricingSection } from "./components/pricing-section";
import { PricingFaq } from "./components/pricing-faq";
import { ProgressSection } from "./components/progress-section";
import { RealLifeSection } from "./components/real-life-section";
import { Reveal } from "./components/reveal";
import { Container } from "./components/section";
import { VietnamFirstSection } from "./components/vietnam-first-section";
import { useEffect } from "react";

import { captureReferralCode } from "@/src/features/billing/referral-storage";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The AIVO landing page.
 *
 * The page tells one story in order: what AIVO is, how it works, what the AI
 * coach does, what the product can do, what the local food means, how the
 * progress looks, why the plan is personal, and finally the single action to
 * take.
 */
export function LandingPage() {
  const { t } = useLocale();

  // A friend who opens an invite link keeps the code until the onboarding.
  useEffect(() => {
    captureReferralCode(window.location.search);
  }, []);

  return (
    <LandingAuthProvider>
      {/*
        The landing page sits on its own dark green field. The field is set
        here and not on the body, because the body belongs to the signed-in
        experience, which keeps its own palette.
      */}
      <div className="bg-forest-900">
        <a
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-mint-500 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-forest-900"
          href="#main"
        >
          {t("a11y.skipToContent")}
        </a>

        <Navbar />

        <main id="main">
          <Hero />

          {/*
            The order of the sections is the order of the navigation: a link
            of the menu bar points at a section, and the section it points at
            is the next one the visitor reads. The story of the page and the
            menu therefore never disagree.
          */}
          <HowItWorks />
          <RealLifeSection />
          <AiCoachSection />
          <FeaturesSection />

          {/*
            The day explorer follows the pillars: it shows what the connection
            between the nutrition and the training looks like in a real day.
          */}
          <section className="border-b border-forest-800 bg-forest-900 py-20">
            <Container>
              <DayExplorer />
            </Container>
          </section>

          <ProgressSection />
          <VietnamFirstSection />
          <PricingSection />
          <PersonalizationSection />
          <FinalCta />
        </main>

        <Footer />
      </div>
    </LandingAuthProvider>
  );
}
