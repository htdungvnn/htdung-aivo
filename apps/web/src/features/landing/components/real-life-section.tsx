"use client";

import type { TranslationKey } from "@aivo/i18n";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { GlassCard } from "./landing-primitives";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * One situation of the real life.
 *
 * Each situation shows what the plan was and what AIVO replaced it with, so
 * the visitor sees the adaptation as a change, not as a slogan.
 */
type Situation = {
  badge: TranslationKey;
  time: TranslationKey;
  body: TranslationKey;
  actionLabel: TranslationKey;
  before: TranslationKey;
  after: TranslationKey;
  note: TranslationKey;
  tone: "amber" | "blue";
};

/**
 * The two situations.
 *
 * The scenarios are the ones the product is built for: a late evening after
 * a long day, and a meal that was not in the plan. Both are the kind of day
 * that makes a fixed plan fail.
 */
const SITUATIONS: Situation[] = [
  {
    badge: "landing.situation1Badge",
    time: "landing.situation1Time",
    body: "landing.situation1Body",
    actionLabel: "landing.situation1Action",
    before: "landing.situation1Before",
    after: "landing.situation1After",
    note: "landing.situation1Note",
    tone: "amber",
  },
  {
    badge: "landing.situation2Badge",
    time: "landing.situation2Time",
    body: "landing.situation2Body",
    actionLabel: "landing.situation2Action",
    before: "landing.situation2Before",
    after: "landing.situation2After",
    note: "landing.situation2Note",
    tone: "blue",
  },
];

/**
 * The real-life section.
 *
 * The section answers the objection the page has to answer: a plan that
 * breaks the first time the week does not go as planned is worthless. So the
 * page shows two broken days and what AIVO did with them.
 */
export function RealLifeSection() {
  const { t } = useLocale();

  const tones = {
    amber: "border-amber-500/30 bg-amber-500/15 text-amber-300",
    blue: "border-blue-500/30 bg-blue-500/15 text-blue-300",
  };

  return (
    <section className="border-b border-forest-800 bg-forest-900 py-20">
      <Container>
        <div className="mx-auto mb-10 max-w-xl text-center">
          <span className="mb-1 block text-xs font-bold tracking-wider text-mint-400 uppercase">
            {t("landing.realLifeEyebrow")}
          </span>
          <h3 className="text-2xl font-black text-white">
            {t("landing.realLifeHeading")}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {SITUATIONS.map((situation, index) => (
            <Reveal delay={index * 100} key={situation.badge}>
              <GlassCard className="h-full border-forest-700 p-6 transition hover:border-forest-600 sm:p-7">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${tones[situation.tone]}`}
                  >
                    {t(situation.badge)}
                  </span>
                  <span className="text-xs text-slate-400">
                    {t(situation.time)}
                  </span>
                </div>

                <p className="mb-5 text-sm leading-relaxed text-slate-300">
                  {t(situation.body)}
                </p>

                <div className="space-y-3 rounded-[var(--radius-card)] border border-forest-700/90 bg-forest-850 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-mint-400">
                    <span aria-hidden="true">🤖</span>
                    {t(situation.actionLabel)}
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-[var(--radius-control)] border border-forest-800 bg-forest-900 p-2.5">
                      <span className="block text-[0.625rem] text-slate-400">
                        {t("landing.realLifeBefore")}
                      </span>
                      <span className="text-slate-400 line-through">
                        {t(situation.before)}
                      </span>
                    </div>
                    <div className="rounded-[var(--radius-control)] border border-mint-500/30 bg-mint-500/10 p-2.5">
                      <span className="block text-[0.625rem] font-semibold text-mint-400">
                        {t("landing.realLifeAfter")}
                      </span>
                      <span className="font-bold text-white">
                        {t(situation.after)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[0.6875rem] text-slate-400 italic">
                    {t(situation.note)}
                  </p>
                </div>
              </GlassCard>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
