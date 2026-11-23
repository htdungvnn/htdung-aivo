"use client";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { GlassCard } from "./landing-primitives";
import { BrandMark } from "@/src/features/landing/components/logo";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The comparison between a generic assistant and AIVO.
 *
 * The comparison is the argument of the section, so it is a table: a reader
 * can compare the two columns line by line.
 */
function ComparisonTable() {
  const { t } = useLocale();

  const rows = [
    {
      criterion: t("landing.compareContext"),
      generic: t("landing.compareContextGeneric"),
      aivo: t("landing.compareContextAivo"),
    },
    {
      criterion: t("landing.compareFood"),
      generic: t("landing.compareFoodGeneric"),
      aivo: t("landing.compareFoodAivo"),
    },
    {
      criterion: t("landing.compareAdapt"),
      generic: t("landing.compareAdaptGeneric"),
      aivo: t("landing.compareAdaptAivo"),
    },
  ];

  return (
    <div className="mb-16">
      <div className="mx-auto mb-8 max-w-xl text-center">
        <span className="mb-1 block text-xs font-bold tracking-wider text-mint-400 uppercase">
          {t("landing.compareEyebrow")}
        </span>
        <h3 className="text-2xl font-black text-white">
          {t("landing.compareHeading")}
        </h3>
      </div>

      <GlassCard className="overflow-hidden border-forest-700 shadow-xl">
        <div className="grid grid-cols-12 border-b border-forest-700 bg-forest-900/90 px-6 py-4 text-xs font-bold tracking-wider text-slate-400 uppercase">
          <div className="col-span-4 sm:col-span-3">{t("landing.compareCriterion")}</div>
          <div className="col-span-4 sm:col-span-4">
            {t("landing.compareGeneric")}
          </div>
          <div className="col-span-4 flex items-center gap-1.5 text-mint-400 sm:col-span-5">
            <span aria-hidden="true">▲</span>
            {t("landing.compareAivo")}
          </div>
        </div>

        <div className="divide-y divide-forest-800 text-xs sm:text-sm">
          {rows.map((row, index) => (
            <div
              className={`grid grid-cols-12 items-center px-6 py-4 ${
                index % 2 === 1 ? "bg-forest-900/40" : ""
              }`}
              key={row.criterion}
            >
              <div className="col-span-4 font-semibold text-white sm:col-span-3">
                {row.criterion}
              </div>
              <div className="col-span-4 pr-2 text-slate-400 sm:col-span-4">
                {row.generic}
              </div>
              <div className="col-span-4 flex items-start gap-1.5 pl-2 font-medium text-mint-300 sm:col-span-5">
                <span aria-hidden="true" className="font-bold text-mint-400">
                  ✓
                </span>
                {row.aivo}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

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
      icon: "⏱",
      label: t("landing.adjustmentDuration"),
      value: t("landing.adjustmentDurationValue"),
    },
    {
      icon: "📊",
      label: t("landing.adjustmentIntensity"),
      value: t("landing.adjustmentIntensityValue"),
    },
    {
      icon: "🥗",
      label: t("landing.adjustmentProtein"),
      value: t("landing.adjustmentProteinValue"),
    },
  ];

  return (
    <section
      className="scroll-mt-24 border-b border-forest-800 bg-forest-850 py-20"
      id="ai-coach"
    >
      <Container>
        <div className="mb-16 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <span className="block text-xs font-bold tracking-wider text-mint-400 uppercase">
              {t("landing.aiCoachEyebrow")}
            </span>
            <h2 className="text-3xl leading-tight font-black tracking-tight text-white sm:text-4xl">
              {t("landing.aiCoachHeadingLine1")}
              <br />
              {t("landing.aiCoachHeadingLine2")}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {t("landing.aiCoachLead")}
            </p>

            <div className="inline-flex items-center gap-3 pt-2">
              <span className="rounded-full border border-forest-600 px-3 py-1.5 text-xs font-medium text-slate-400">
                {t("landing.genericAssistant")}
              </span>
              <span aria-hidden="true" className="font-bold text-mint-400">
                →
              </span>
              <span className="rounded-full border border-mint-500/30 bg-mint-500/10 px-3 py-1.5 text-xs font-semibold text-mint-300">
                {t("landing.contextualAdvice")}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <GlassCard className="relative overflow-hidden border-forest-700 p-6 shadow-2xl sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-mint-500/10 blur-3xl"
              />

              {/* The question of the visitor. */}
              <div className="mb-4 flex items-start justify-end gap-3">
                <p className="max-w-sm rounded-[var(--radius-card)] rounded-tr-sm border border-forest-600 bg-forest-700 px-4 py-3 text-xs text-slate-200 sm:text-sm">
                  {t("landing.userMessage")}
                </p>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-600 text-xs font-bold text-slate-300"
                >
                  👤
                </span>
              </div>

              {/* The answer of AIVO. */}
              <div className="mb-6 flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint-500 text-sm font-extrabold text-forest-900 shadow-sm">
                  <BrandMark size={15} />
                </span>
                <p className="max-w-md rounded-[var(--radius-card)] rounded-tl-sm border border-forest-700 bg-forest-800 px-4 py-3.5 text-xs leading-relaxed text-slate-100 sm:text-sm">
                  {t("landing.aivoMessage")}
                </p>
              </div>

              {/* What the coach changed because of that answer. */}
              <div className="border-t border-forest-700/80 pt-4">
                <p className="mb-3 text-[0.6875rem] font-semibold tracking-wider text-slate-400 uppercase">
                  {t("landing.todaysAdjustments")}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {adjustments.map((adjustment) => (
                    <div
                      className="flex items-center gap-2 rounded-[var(--radius-control)] border border-forest-700 bg-forest-900/80 px-3 py-2.5"
                      key={adjustment.label}
                    >
                      <span aria-hidden="true" className="text-mint-400">
                        {adjustment.icon}
                      </span>
                      <div>
                        <div className="text-[0.625rem] text-slate-400">
                          {adjustment.label}
                        </div>
                        <div className="text-xs font-bold text-white">
                          {adjustment.value}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <p className="mt-3 text-right text-[0.625rem] text-slate-500 italic">
                {t("landing.illustrationNote")}
              </p>
            </GlassCard>
          </div>
        </div>

        <ComparisonTable />

        <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: "👁",
              title: t("landing.pillarVisionTitle"),
              body: t("landing.pillarVisionBody"),
            },
            {
              icon: "⚡",
              title: t("landing.pillarRecoveryTitle"),
              body: t("landing.pillarRecoveryBody"),
            },
            {
              icon: "🔄",
              title: t("landing.pillarAdaptTitle"),
              body: t("landing.pillarAdaptBody"),
            },
          ].map((pillar) => (
            <Reveal key={pillar.title}>
              <GlassCard
                className="h-full border-forest-700/80 p-6 transition hover:border-mint-500/40"
                hover
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-mint-500/10 text-lg font-bold text-mint-400">
                  <span aria-hidden="true">{pillar.icon}</span>
                </div>
                <h4 className="mb-2 text-base font-bold text-white">
                  {pillar.title}
                </h4>
                <p className="text-xs leading-relaxed text-slate-400">
                  {pillar.body}
                </p>
              </GlassCard>
            </Reveal>
          ))}
        </div>

        {/* The promise about the data of the user. */}
        <GlassCard className="flex flex-col items-center justify-between gap-4 border-forest-700 bg-forest-900 p-4 sm:flex-row sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 font-bold text-mint-400">
              <span aria-hidden="true">🛡</span>
            </span>
            <div>
              <div className="text-xs font-bold text-white">
                {t("landing.safetyTitle")}
              </div>
              <div className="text-[0.6875rem] text-slate-400">
                {t("landing.safetyBody")}
              </div>
            </div>
          </div>
          <a
            className="shrink-0 cursor-pointer text-xs font-semibold text-mint-400 hover:underline"
            href="/legal/privacy"
          >
            {t("landing.safetyLink")}
          </a>
        </GlassCard>
      </Container>
    </section>
  );
}
