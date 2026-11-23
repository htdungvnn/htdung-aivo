"use client";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { GlassCard } from "./landing-primitives";
import { BrandMark } from "@/src/features/landing/components/logo";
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
    { icon: "🎯", label: t("landing.signalGoal"), value: t("landing.signalGoalValue") },
    { icon: "📅", label: t("landing.signalSchedule"), value: t("landing.signalScheduleValue") },
    { icon: "⏱", label: t("landing.signalTime"), value: t("landing.signalTimeValue") },
    { icon: "🍜", label: t("landing.signalFood"), value: t("landing.signalFoodValue") },
    { icon: "🏋", label: t("landing.signalWorkout"), value: t("landing.signalWorkoutValue") },
    { icon: "📊", label: t("landing.signalExperience"), value: t("landing.signalExperienceValue") },
  ];

  const promises = [
    t("landing.personalizationPromise1"),
    t("landing.personalizationPromise2"),
    t("landing.personalizationPromise3"),
  ];

  return (
    <section className="border-b border-forest-800 bg-forest-850 py-20">
      <Container>
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <h2 className="text-3xl leading-tight font-black tracking-tight text-white sm:text-4xl">
              {t("landing.personalizationHeadingLine1")}
              <br />
              <span className="text-mint-400">{t("landing.personalizationHeadingLine2")}</span>
            </h2>
            <p className="text-sm text-slate-300">
              {t("landing.personalizationLead")}
            </p>

            <div className="flex flex-wrap gap-2.5 pt-2">
              {signals.map((signal) => (
                <span
                  className="flex items-center gap-2 rounded-[var(--radius-control)] border border-forest-700 bg-forest-800 px-3.5 py-2 text-xs font-medium text-slate-200"
                  key={signal.label}
                >
                  <span aria-hidden="true">{signal.icon}</span>
                  {signal.label}:{" "}
                  <strong className="text-mint-400">{signal.value}</strong>
                </span>
              ))}
            </div>
          </div>

          {/* The arrow between the inputs and the result. */}
          <div className="hidden justify-center lg:col-span-1 lg:flex">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-forest-600 bg-forest-800 text-lg font-bold text-mint-400">
              →
            </span>
          </div>

          <Reveal className="lg:col-span-5" delay={120}>
            <GlassCard className="aivo-glow relative border-mint-500/40 p-6 sm:p-7">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] bg-mint-500 text-forest-900">
                  <BrandMark size={14} />
                </span>
                <h3 className="text-base font-bold text-white">
                  {t("landing.yourAivoPlan")}
                </h3>
              </div>

              <ul className="space-y-3 text-xs text-slate-200 sm:text-sm">
                {promises.map((promise) => (
                  <li className="flex items-start gap-2.5" key={promise}>
                    <span
                      aria-hidden="true"
                      className="mt-0.5 font-bold text-mint-400"
                    >
                      ✓
                    </span>
                    {promise}
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex items-center justify-between border-t border-forest-700 pt-4">
                <span className="text-xs font-medium text-mint-400">
                  {t("landing.personalizationReady")}
                </span>
                <a
                  className="text-xs font-bold text-white underline hover:text-mint-300"
                  href="#pricing"
                >
                  {t("landing.personalizationStart")}
                </a>
              </div>
            </GlassCard>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
