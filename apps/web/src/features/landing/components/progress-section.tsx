"use client";

import { ProgressExplorer } from "./progress-explorer";
import { Reveal } from "./reveal";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The progress section.
 *
 * The section leads with the dashboard of the progress, because that is
 * where the numbers of the user live. The explorer is a real one: the
 * visitor can switch the signal and the period, and every chart is labelled
 * as an example.
 */
export function ProgressSection() {
  const { t } = useLocale();

  return (
    <section
      className="scroll-mt-24 border-b border-forest-800 bg-forest-900 py-20"
      id="progress"
    >
      <Container>
        <div className="mb-10 max-w-2xl">
          <span className="mb-1 block text-xs font-bold tracking-wider text-mint-400 uppercase">
            {t("landing.progressEyebrow")}
          </span>
          <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            {t("landing.progressHeading")}
          </h2>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">
            {t("landing.progressLead")}
          </p>
        </div>

        <Reveal>
          <ProgressExplorer />
        </Reveal>
      </Container>
    </section>
  );
}
