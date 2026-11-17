"use client";

import { ProgressExplorer } from "./progress-explorer";
import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The progress section.
 *
 * The section leads with weight because that is the number people recognise,
 * but the explorer next to it shows the signals AIVO actually uses: the
 * nutrition, the training and the habits. The section is about understanding
 * the change, not about a single value.
 */
export function ProgressSection() {
  const { t } = useLocale();

  const reads = [
    t("landing.readsTrend"),
    t("landing.readsConsistency"),
    t("landing.readsIntake"),
  ];

  return (
    <section className="bg-surface py-16 lg:py-24" id="progress">
      <Container>
        <SectionHeader
          eyebrow={t("landing.progressEyebrow")}
          heading={t("landing.progressHeading")}
          lead={t("landing.progressLead")}
        />

        <Reveal className="mt-12">
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <ProgressExplorer />

            <div className="rounded-[var(--radius-card)] bg-lavender p-6">
              <p className="text-[0.9375rem] font-semibold text-brand/70">
                {t("landing.whatAivoReads")}
              </p>
              <ul className="mt-4 space-y-3">
                {reads.map((item) => (
                  <li
                    className="flex items-start gap-2.5 text-[0.9375rem] leading-[1.6] text-ink"
                    key={item}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
