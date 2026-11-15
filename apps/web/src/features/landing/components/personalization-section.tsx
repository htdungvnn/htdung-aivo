"use client";

import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * Personalization.
 *
 * The signals are shown as the inputs AIVO actually collects, so a visitor
 * can recognise their own situation in the list. The panel that follows is
 * the result those inputs produce.
 */
export function PersonalizationSection() {
  const { t } = useLocale();

  const signals = [
    { label: t("landing.signalGoal"), value: t("landing.signalGoalValue") },
    { label: t("landing.signalWorkout"), value: t("landing.signalWorkoutValue") },
    { label: t("landing.signalSchedule"), value: t("landing.signalScheduleValue") },
    { label: t("landing.signalTime"), value: t("landing.signalTimeValue") },
    { label: t("landing.signalFood"), value: t("landing.signalFoodValue") },
    { label: t("landing.signalExperience"), value: t("landing.signalExperienceValue") },
    { label: t("landing.signalSleep"), value: t("landing.signalSleepValue") },
  ];

  const pillars = [
    t("landing.nutrition"),
    t("landing.training"),
    t("landing.habits"),
  ];

  return (
    <section className="overflow-hidden py-16 lg:py-24">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeader
              eyebrow={t("landing.personalizationEyebrow")}
              heading={t("landing.personalizationHeading")}
              lead={t("landing.personalizationLead")}
            />

            <Reveal className="mt-9">
              <dl className="grid gap-3 sm:grid-cols-2">
                {signals.map((signal) => (
                  <div
                    className="flex items-baseline justify-between gap-4 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-3"
                    key={signal.label}
                  >
                    <dt className="text-[0.8125rem] font-medium text-muted">
                      {signal.label}
                    </dt>
                    <dd className="text-[0.9375rem] font-semibold text-ink">
                      {signal.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <Reveal delay={120} className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-6 -z-10 rounded-[var(--radius-hero)] bg-[radial-gradient(55%_55%_at_50%_50%,rgba(127,227,176,0.25),transparent_70%)]"
            />
            <div className="rounded-[var(--radius-panel)] border border-brand/20 bg-surface p-8 text-center shadow-[var(--shadow-panel)] sm:p-10">
              <p className="text-[0.9375rem] font-semibold text-brand/70">
                {t("landing.yourAivoPlan")}
              </p>
              <p className="aivo-headline mt-4 text-[1.75rem] leading-[1.2] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.25rem]">
                {t("landing.builtAroundYou")}
              </p>
              <p className="mx-auto mt-4 max-w-[30ch] text-[0.9375rem] leading-[1.7] text-muted">
                {t("landing.builtAroundYouDetail")}
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {pillars.map((item) => (
                  <p
                    className="rounded-[var(--radius-control)] bg-mist px-4 py-3 text-[0.875rem] font-semibold text-brand"
                    key={item}
                  >
                    {item}
                  </p>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
