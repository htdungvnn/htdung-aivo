import { SiteFooter, SiteHeader } from "./_components/site-chrome";
import { HeroSection } from "./_components/hero";
import { MetricsBar } from "./_components/metrics-bar";
import { DifferenceSection } from "./_components/difference-section";
import { FeaturesSection } from "./_components/features-section";
import { PricingSection } from "./_components/pricing-section";
import { DownloadSection } from "./_components/download-section";
import { FaqSection } from "./_components/faq-section";
import { SecuritySection } from "./_components/security-section";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="w-full bg-background pt-16">
        <HeroSection />
        <MetricsBar />
        <DifferenceSection />
        <FeaturesSection />
        <PricingSection />
        <FaqSection />
        <SecuritySection />
        <DownloadSection />
      </main>
      <SiteFooter />
    </>
  );
}
