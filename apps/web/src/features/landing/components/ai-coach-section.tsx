"use client";

import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The AI Coach section.
 *
 * This is the section that separates AIVO from a generic chatbot, so the
 * conversation is shown next to the concrete changes the coach made. The
 * contrast between a generic assistant and AIVO is the argument itself.
 */
export function AiCoachSection() {
  const { t } = useLocale();

  const adjustments = [
    {
      label: t("landing.adjustmentWorkout"),
      before: "45 min",
      after: "30 min",
    },
    {
      label: t("landing.adjustmentIntensity"),
      before: t("landing.intensityMedium"),
      after: t("landing.intensityLight"),
    },
    {
      label: t("landing.adjustmentProtein"),
      before: "120g",
      after: "120g",
      kept: true,
    },
  ];

  return (
    <section className="bg-brand-deep py-16 lg:py-24" id="ai-coach">
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <SectionHeader
              eyebrow={t("landing.aiCoachEyebrow")}
              heading={t("landing.aiCoachHeading")}
              lead={t("landing.aiCoachLead")}
              tone="dark"
            />

            <Reveal className="mt-9">
              <dl className="space-y-3">
                <div className="rounded-[var(--radius-card)] border border-white/12 bg-white/5 p-5">
                  <dt className="text-[0.9375rem] font-semibold text-white/70">
                    {t("landing.genericAssistant")}
                  </dt>
                  <dd className="mt-2 text-[0.9375rem] leading-[1.6] text-white/80">
                    {t("landing.genericAssistantQuote")}
                  </dd>
                </div>
                <div className="rounded-[var(--radius-card)] border border-accent/35 bg-accent/10 p-5">
                  <dt className="text-[0.9375rem] font-semibold text-accent-soft">
                    AIVO
                  </dt>
                  <dd className="mt-2 text-[0.9375rem] leading-[1.6] font-medium text-white">
                    {t("landing.aivoAssistantAnswer")}
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>

          <Reveal delay={120}>
            <div className="rounded-[var(--radius-panel)] border border-white/12 bg-white/[0.06] p-5 shadow-[var(--shadow-panel)] sm:p-7">
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-5">
                <span className="grid h-8 w-8 place-items-center rounded-[var(--radius-control)] bg-accent">
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="16"
                    viewBox="0 0 18 18"
                    width="16"
                  >
                    <path
                      d="M3.5 12.5c2.6 0 3.4-3.4 5.2-4.9 1.5-1.2 3.4-1.3 5.3-1.4"
                      stroke="var(--color-accent-ink)"
                      strokeLinecap="round"
                      strokeWidth="2"
                    />
                    <circle
                      cx="3.5"
                      cy="12.5"
                      fill="var(--color-accent-ink)"
                      r="1.6"
                    />
                    <circle
                      cx="14"
                      cy="6.2"
                      fill="var(--color-accent-ink)"
                      r="1.6"
                    />
                  </svg>
                </span>
                <p className="text-sm font-semibold text-white">
                  {t("landing.aivoCoach")}
                </p>
              </div>

              <div className="mt-6 space-y-5">
                <div className="max-w-[85%]">
                  <p className="text-[0.8125rem] font-semibold text-white/70">
                    {t("landing.you")}
                  </p>
                  <p className="mt-2 rounded-[var(--radius-card)] rounded-tl-sm bg-white/10 px-4 py-3 text-[0.9375rem] leading-[1.6] text-white/90">
                    {t("landing.userMessage")}
                  </p>
                </div>

                <div className="ml-auto max-w-[92%]">
                  <p className="text-right text-[0.8125rem] font-semibold text-accent">
                    AIVO
                  </p>
                  <p className="mt-2 rounded-[var(--radius-card)] rounded-tr-sm bg-accent px-4 py-3 text-[0.9375rem] leading-[1.6] font-medium text-accent-ink">
                    {t("landing.aivoMessage")}
                  </p>
                </div>
              </div>

              <div className="mt-7 rounded-[var(--radius-card)] border border-white/12 bg-brand-hover/60 p-5">
                <p className="text-[0.8125rem] font-semibold text-white/75">
                  {t("landing.todaysAdjustments")}
                </p>
                <dl className="mt-4 space-y-3">
                  {adjustments.map((adjustment) => (
                    <div
                      className="flex items-baseline justify-between gap-4"
                      key={adjustment.label}
                    >
                      <dt className="text-[0.9375rem] font-medium text-white/85">
                        {adjustment.label}
                      </dt>
                      <dd className="flex items-baseline gap-2 text-[0.9375rem] tabular-nums">
                        <span
                          className={
                            adjustment.kept
                              ? "text-white/60"
                              : "text-white/60 line-through"
                          }
                        >
                          {adjustment.before}
                        </span>
                        <span aria-hidden="true" className="text-accent-soft">
                          &rarr;
                        </span>
                        <span className="font-bold text-accent-soft">
                          {adjustment.after}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
