"use client";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { GlassCard, ProgressTrack, ShareTrack } from "./landing-primitives";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * One pillar of the product.
 *
 * Every pillar carries a small readout of what it does, so the visitor
 * reads a number instead of a promise.
 */
type Pillar = {
  number: string;
  title: string;
  body: string;
  badge: string;
  badgeTone: "mint" | "muted" | "emerald" | "amber";
  /** The readout under the pillar. */
  readout: React.ReactNode;
};

/**
 * The eight pillars of the product.
 *
 * The list is the map of the product: the nutrition, the training, the
 * scan, the local food, the progress, the report, the streak and the
 * personalization. Each one is a capability the product actually has.
 */
function Pillars() {
  const { t } = useLocale();

  const badgeTone = {
    mint: "border-mint-500/20 bg-mint-500/10 text-mint-400",
    muted: "border-forest-700 bg-forest-800 text-slate-300",
    emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    amber: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  };

  const pillars: Pillar[] = [
    {
      number: "01",
      title: t("landing.pillar1Title"),
      body: t("landing.pillar1Body"),
      badge: t("landing.pillar1Badge"),
      badgeTone: "mint",
      readout: (
        <div className="space-y-1.5 rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2.5">
          <div className="flex justify-between text-[0.625rem] text-slate-300">
            <span>{t("landing.pillar1Ratio")}</span>
            <span className="font-bold text-mint-400">30P • 45C • 25F</span>
          </div>
          <ShareTrack
            shares={[
              { value: 30, color: "#34d399" },
              { value: 45, color: "#2dd4bf" },
              { value: 25, color: "#10b981" },
            ]}
          />
        </div>
      ),
    },
    {
      number: "02",
      title: t("landing.pillar2Title"),
      body: t("landing.pillar2Body"),
      badge: t("landing.pillar2Badge"),
      badgeTone: "muted",
      readout: (
        <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2 text-[0.6875rem]">
          <span className="flex items-center gap-1 text-slate-300">
            <span aria-hidden="true">🏋</span> {t("landing.pillar2Gym")}
          </span>
          <span aria-hidden="true" className="font-bold text-mint-400">
            →
          </span>
          <span className="flex items-center gap-1 text-mint-300">
            <span aria-hidden="true">🏠</span> {t("landing.pillar2Home")}
          </span>
        </div>
      ),
    },
    {
      number: "03",
      title: t("landing.pillar3Title"),
      body: t("landing.pillar3Body"),
      badge: t("landing.pillar3Badge"),
      badgeTone: "mint",
      readout: (
        <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2.5 text-[0.6875rem]">
          <span className="flex items-center gap-1 text-slate-300">
            <span aria-hidden="true">📷</span> {t("landing.pillar3Scan")}
          </span>
          <span className="font-extrabold text-mint-400">
            {t("landing.pillar3Speed")}
          </span>
        </div>
      ),
    },
    {
      number: "04",
      title: t("landing.pillar4Title"),
      body: t("landing.pillar4Body"),
      badge: t("landing.pillar4Badge"),
      badgeTone: "emerald",
      readout: (
        <div className="flex justify-around rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2 text-[0.625rem] font-medium text-slate-300">
          <span>{t("landing.pillar4North")}</span>
          <span aria-hidden="true" className="text-forest-700">
            |
          </span>
          <span>{t("landing.pillar4Central")}</span>
          <span aria-hidden="true" className="text-forest-700">
            |
          </span>
          <span>{t("landing.pillar4South")}</span>
        </div>
      ),
    },
    {
      number: "05",
      title: t("landing.pillar5Title"),
      body: t("landing.pillar5Body"),
      badge: t("landing.pillar5Badge"),
      badgeTone: "muted",
      readout: (
        <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2.5 text-[0.6875rem]">
          <span className="text-slate-400">{t("landing.pillar5Label")}</span>
          <span className="font-bold text-mint-400">
            {t("landing.pillar5Value")}
          </span>
        </div>
      ),
    },
    {
      number: "06",
      title: t("landing.pillar6Title"),
      body: t("landing.pillar6Body"),
      badge: t("landing.pillar6Badge"),
      badgeTone: "mint",
      readout: (
        <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2.5 text-[0.6875rem]">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span aria-hidden="true">📈</span> {t("landing.pillar6Label")}
          </span>
          <span className="font-extrabold text-white">
            {t("landing.pillar6Value")}
          </span>
        </div>
      ),
    },
    {
      number: "07",
      title: t("landing.pillar7Title"),
      body: t("landing.pillar7Body"),
      badge: t("landing.pillar7Badge"),
      badgeTone: "amber",
      readout: (
        <div className="space-y-1 rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2.5">
          <div className="flex justify-between text-[0.625rem] text-slate-300">
            <span>{t("landing.pillar7Label")}</span>
            <span className="font-bold text-mint-400">
              {t("landing.pillar7Value")}
            </span>
          </div>
          <ProgressTrack value={72} />
        </div>
      ),
    },
    {
      number: "08",
      title: t("landing.pillar8Title"),
      body: t("landing.pillar8Body"),
      badge: t("landing.pillar8Badge"),
      badgeTone: "mint",
      readout: (
        <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-forest-700/80 bg-forest-850 p-2.5 text-[0.6875rem]">
          <span className="text-slate-300">{t("landing.pillar8Label")}</span>
          <span className="font-bold text-mint-400">
            {t("landing.pillar8Value")}
          </span>
        </div>
      ),
    },
  ];

  return (
    <div className="mb-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {pillars.map((pillar, index) => (
        <Reveal delay={index * 60} key={pillar.number}>
          <GlassCard
            className="flex h-full flex-col justify-between border-forest-700/80 p-5 transition hover:border-mint-500/40"
            hover
          >
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-mint-500/10 text-sm font-bold text-mint-400">
                  {pillar.number}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 text-[0.625rem] font-semibold ${badgeTone[pillar.badgeTone]}`}
                >
                  {pillar.badge}
                </span>
              </div>
              <h4 className="mb-1.5 text-sm font-bold text-white">
                {pillar.title}
              </h4>
              <p className="mb-3 text-xs leading-relaxed text-slate-400">
                {pillar.body}
              </p>
            </div>
            {pillar.readout}
          </GlassCard>
        </Reveal>
      ))}
    </div>
  );
}

/**
 * The features section.
 *
 * The section leads with the eight pillars, then shows what the connection
 * between the nutrition and the training looks like in a real day. The day
 * the visitor picks drives both cards, because the point of the section is
 * that the two belong to one plan.
 */
export function FeaturesSection() {
  const { t } = useLocale();

  return (
    <section
      className="scroll-mt-24 border-b border-forest-800 bg-forest-900 py-20"
      id="features"
    >
      <Container>
        <div className="mb-12 max-w-2xl">
          <span className="mb-1 block text-xs font-bold tracking-wider text-mint-400 uppercase">
            {t("landing.featuresEyebrow")}
          </span>
          <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            {t("landing.featuresHeading")}
          </h2>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">
            {t("landing.featuresLead")}
          </p>
        </div>

        <Pillars />
      </Container>
    </section>
  );
}
