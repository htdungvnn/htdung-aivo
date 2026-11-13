"use client";

import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * How AIVO works.
 *
 * Three steps, one direction. The numbering is meaningful here because the
 * steps really are a sequence.
 */
export function HowItWorks() {
  const { t } = useLocale();

  const steps = [
    {
      title: t("landing.step1Title"),
      body: t("landing.step1Body"),
      items: [
        t("landing.step1Item1"),
        t("landing.step1Item2"),
        t("landing.step1Item3"),
        t("landing.step1Item4"),
      ],
    },
    {
      title: t("landing.step2Title"),
      body: t("landing.step2Body"),
      items: [
        t("landing.step2Item1"),
        t("landing.step2Item2"),
        t("landing.step2Item3"),
        t("landing.step2Item4"),
      ],
    },
    {
      title: t("landing.step3Title"),
      body: t("landing.step3Body"),
      items: [
        t("landing.step3Item1"),
        t("landing.step3Item2"),
        t("landing.step3Item3"),
        t("landing.step3Item4"),
      ],
    },
  ];

  return (
    <section className="py-16 lg:py-24" id="how-it-works">
      <Container>
        <SectionHeader
          eyebrow={t("landing.howItWorksEyebrow")}
          heading={t("landing.howItWorksHeading")}
          lead={t("landing.howItWorksLead")}
        />

        <ol className="mt-12 grid gap-5 lg:grid-cols-3">
          {steps.map((step, index) => (
            <Reveal as="li" delay={index * 90} key={step.title}>
              <div className="relative flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]">
                <span className="text-[0.9375rem] font-bold text-brand/70 tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-xl leading-[1.25] font-bold tracking-[-0.02em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-3 text-[0.9375rem] leading-[1.65] text-muted">
                  {step.body}
                </p>

                <ul className="mt-6 flex flex-wrap gap-2">
                  {step.items.map((item) => (
                    <li
                      className="rounded-full bg-mist px-3 py-1.5 text-[0.8125rem] font-medium text-brand"
                      key={item}
                    >
                      {item}
                    </li>
                  ))}
                </ul>

                {index < steps.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute -right-2.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 rotate-45 border-r border-t border-line bg-surface lg:block"
                  />
                ) : null}
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
