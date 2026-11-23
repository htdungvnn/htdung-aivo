"use client";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { GlassCard, LivePill, ShareTrack } from "./landing-primitives";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * One step of "how AIVO works".
 *
 * The three steps are a real sequence, so they are numbered.
 */
type Step = {
  title: string;
  aside: string;
  body: string;
  tags: { icon: string; label: string; accent?: boolean }[];
};

/**
 * The three steps of the section.
 *
 * The tags under each step name the answers the survey collects. They are
 * the inputs AIVO really asks for, so a visitor recognises their own
 * situation in the list.
 */
function Steps() {
  const { t } = useLocale();

  const steps: Step[] = [
    {
      title: t("landing.step1Title"),
      aside: t("landing.step1Aside"),
      body: t("landing.step1Body"),
      tags: [
        { icon: "🎯", label: t("landing.signalGoalValue") },
        { icon: "⚡", label: t("landing.step1TagTime"), accent: true },
        { icon: "🍜", label: t("landing.signalFoodValue") },
      ],
    },
    {
      title: t("landing.step2Title"),
      aside: t("landing.step2Aside"),
      body: t("landing.step2Body"),
      tags: [],
    },
    {
      title: t("landing.step3Title"),
      aside: t("landing.step3Aside"),
      body: t("landing.step3Body"),
      tags: [],
    },
  ];

  return (
    <ol className="mb-16 grid grid-cols-1 gap-6 md:grid-cols-3">
      {steps.map((step, index) => (
        <Reveal as="li" delay={index * 90} key={step.title}>
          <GlassCard
            as="article"
            className="flex h-full flex-col justify-between border-forest-700/80 p-5 transition duration-300 hover:border-mint-500/40"
          >
            <div>
              {index === 0 ? (
                <div className="relative mb-4 overflow-hidden rounded-[var(--radius-control)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={t("landing.step1ImageAlt")}
                    className="h-36 w-full rounded-[var(--radius-control)] border border-emerald-500/20 object-cover"
                    src="/landing/step1-about.jpg"
                  />
                  <span className="absolute top-2 left-2 rounded-full border border-forest-700 bg-forest-900/90 px-2 py-0.5 text-[0.625rem] font-black text-mint-400 backdrop-blur-md">
                    {t("landing.stepBadge", { number: index + 1 })}
                  </span>
                  <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded border border-forest-700 bg-forest-950/80 px-2 py-0.5 text-[0.625rem] text-mint-300 backdrop-blur-md">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint-400"
                    />
                    {t("landing.step1SurveyTime")}
                  </span>
                </div>
              ) : null}

              {index === 1 ? (
                <div className="relative mb-4 overflow-hidden rounded-[var(--radius-control)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={t("landing.step2ImageAlt")}
                    className="h-36 w-full rounded-[var(--radius-control)] border border-emerald-500/20 object-cover"
                    src="/landing/step2-plan.jpg"
                  />
                  <span className="absolute top-2 left-2 rounded-full border border-forest-700 bg-forest-900/90 px-2 py-0.5 text-[0.625rem] font-black text-mint-400 backdrop-blur-md">
                    {t("landing.stepBadge", { number: index + 1 })}
                  </span>
                  <span className="absolute right-2 bottom-2 rounded border border-forest-700 bg-forest-950/80 px-2 py-0.5 text-[0.625rem] font-semibold text-white backdrop-blur-md">
                    {t("landing.step2CalorieTarget")}
                  </span>
                </div>
              ) : null}

              {index === 2 ? (
                <div className="relative mb-4 flex h-36 flex-col justify-center rounded-[var(--radius-control)] border border-forest-700 bg-forest-850 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[0.625rem] font-bold text-mint-400">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 animate-ping rounded-full bg-mint-400"
                      />
                      {t("landing.step3LiveLabel")}
                    </span>
                    <span className="rounded border border-forest-700 bg-forest-800 px-2 py-0.5 text-[0.625rem] font-bold text-slate-300">
                      {t("landing.step3Score")}
                    </span>
                  </div>
                  <div className="mb-2 grid grid-cols-2 gap-2 text-[0.6875rem]">
                    <div className="rounded-[var(--radius-control)] border border-forest-750 bg-forest-900 p-2">
                      <span className="block text-[0.625rem] text-slate-400">
                        {t("landing.step3SleepLabel")}
                      </span>
                      <span className="font-bold text-white">
                        7,2 {t("landing.step3Hours")}
                      </span>
                    </div>
                    <div className="rounded-[var(--radius-control)] border border-forest-750 bg-forest-900 p-2">
                      <span className="block text-[0.625rem] text-slate-400">
                        {t("landing.step3EnergyLabel")}
                      </span>
                      <span className="font-bold text-amber-300">
                        {t("landing.intensityMedium")}
                      </span>
                    </div>
                  </div>
                  <div className="rounded border border-mint-500/20 bg-mint-500/10 px-2 py-1 text-center text-[0.625rem] font-medium text-mint-300">
                    {t("landing.step3AutoAction")}
                  </div>
                  <span className="absolute top-2 left-2 rounded-full border border-forest-700 bg-forest-900/90 px-2 py-0.5 text-[0.625rem] font-black text-mint-400 backdrop-blur-md">
                    {t("landing.stepBadge", { number: index + 1 })}
                  </span>
                </div>
              ) : null}

              <h3 className="mb-1.5 flex items-center justify-between text-lg font-bold text-white">
                <span>{step.title}</span>
                <span className="text-xs font-normal text-mint-400">
                  {step.aside}
                </span>
              </h3>
              <p className="mb-4 text-xs leading-relaxed text-slate-400">
                {step.body}
              </p>
            </div>

            {index === 0 ? (
              <div className="flex flex-wrap gap-1.5 border-t border-forest-700/60 pt-3">
                {step.tags.map((tag) => (
                  <span
                    className="flex items-center gap-1 rounded-full border border-forest-600 bg-forest-800 px-2.5 py-1 text-[0.6875rem] text-slate-200"
                    key={tag.label}
                  >
                    <span
                      aria-hidden="true"
                      className={
                        tag.accent ? "text-amber-300" : "text-mint-400"
                      }
                    >
                      {tag.icon}
                    </span>
                    {tag.label}
                  </span>
                ))}
              </div>
            ) : null}

            {index === 1 ? (
              <div className="space-y-2 border-t border-forest-700/60 pt-3 text-[0.6875rem]">
                <div className="flex justify-between text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-emerald-400"
                    />
                    {t("landing.protein")}
                  </span>
                  <span className="font-bold text-white">
                    120 g · 30%
                  </span>
                </div>
                <ShareTrack
                  shares={[
                    { value: 30, color: "#34d399" },
                    { value: 45, color: "#2dd4bf" },
                    { value: 25, color: "#10b981" },
                  ]}
                />
                <div className="flex justify-between text-[0.625rem] text-slate-400">
                  <span>{t("landing.step2Carbs")}</span>
                  <span>{t("landing.step2Fat")}</span>
                </div>
              </div>
            ) : null}

            {index === 2 ? (
              <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-forest-700 bg-forest-800 px-3 py-2 text-xs">
                <span className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-slate-300">
                  <span aria-hidden="true">🔄</span>
                  {t("landing.step3AdaptLabel")}
                </span>
                <span className="rounded-full border border-mint-500/30 bg-mint-500/10 px-2.5 py-0.5 text-[0.6875rem] font-bold text-mint-400">
                  {t("landing.step3StreakLabel")}
                </span>
              </div>
            ) : null}
          </GlassCard>
        </Reveal>
      ))}
    </ol>
  );
}

/**
 * One node of the pipeline.
 *
 * The five nodes are the loop of the product: the signals come in, the
 * engine reads them, the plan changes, and the result feeds the next day.
 */
type Node = {
  label: string;
  title: string;
  body: string;
  icon: string;
  rows: { label: string; value: string; muted?: boolean }[];
};

/**
 * The pipeline of AIVO.
 *
 * The diagram is the argument of the section: the data of the user enters on
 * the left, the engine of AIVO reads it in the middle, the plan changes on
 * the right, and the loop closes. Every number of the diagram is labelled as
 * an example, because it describes the sample of the landing page and not a
 * measurement of a visitor.
 */
function Pipeline() {
  const { t } = useLocale();

  const nodes: Node[] = [
    {
      label: t("landing.node1Label"),
      title: t("landing.node1Title"),
      body: t("landing.node1Body"),
      icon: "⏰",
      rows: [
        { label: t("landing.node1Row1"), value: t("landing.node1Row1Value") },
        { label: t("landing.node1Row2"), value: t("landing.node1Row2Value"), muted: true },
      ],
    },
    {
      label: t("landing.node2Label"),
      title: t("landing.node2Title"),
      body: t("landing.node2Body"),
      icon: "🍜",
      rows: [
        { label: t("landing.node2Row1"), value: t("landing.node2Row1Value") },
        { label: t("landing.node2Row2"), value: t("landing.node2Row2Value"), muted: true },
      ],
    },
    {
      label: t("landing.node3Label"),
      title: t("landing.node3Title"),
      body: t("landing.node3Body"),
      icon: "▲",
      rows: [
        { label: t("landing.node3Row1"), value: t("landing.node3Row1Value") },
      ],
    },
    {
      label: t("landing.node4Label"),
      title: t("landing.node4Title"),
      body: t("landing.node4Body"),
      icon: "🎯",
      rows: [
        { label: t("landing.node4Row1"), value: t("landing.node4Row1Value") },
        { label: t("landing.node4Row2"), value: t("landing.node4Row2Value"), muted: true },
      ],
    },
    {
      label: t("landing.node5Label"),
      title: t("landing.node5Title"),
      body: t("landing.node5Body"),
      icon: "🔄",
      rows: [
        { label: t("landing.node5Row1"), value: t("landing.node5Row1Value") },
        { label: t("landing.node5Row2"), value: t("landing.node5Row2Value"), muted: true },
      ],
    },
  ];

  return (
    <GlassCard className="aivo-glow relative mb-16 overflow-hidden rounded-[var(--radius-panel)] border-mint-500/40 bg-forest-900/90 p-6 shadow-2xl sm:p-8 md:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 -z-10 h-80 w-80 rounded-full bg-mint-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-20 -z-10 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div className="flex flex-col justify-between gap-4 border-b border-forest-750 pb-6 md:flex-row md:items-center">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <span className="text-[0.6875rem] font-extrabold tracking-widest text-mint-400 uppercase">
              {t("landing.pipelineEyebrow")}
            </span>
            <span className="rounded-full border border-mint-500/30 bg-mint-500/20 px-2 py-0.5 text-[0.625rem] font-bold text-mint-300">
              {t("landing.pipelineVersion")}
            </span>
          </div>
          <h3 className="flex items-center gap-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
            {t("landing.pipelineHeading")}
            <span className="hidden rounded-full border border-forest-700 bg-forest-800 px-2.5 py-1 text-xs font-semibold text-slate-300 sm:inline-block">
              {t("landing.pipelineBadge")}
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-mint-500/40 bg-forest-950/80 px-3.5 py-1.5 text-xs font-semibold text-mint-300 shadow-inner">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-mint-500" />
            </span>
            <span className="font-mono font-bold tracking-wider">
              {t("landing.pipelineLive")}
            </span>
            <span className="text-slate-500" aria-hidden="true">
              •
            </span>
            <span className="font-normal text-slate-400">
              {t("landing.pipelineSync")}
            </span>
          </span>
        </div>
      </div>

      {/* The packets that travel through the pipeline. */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-forest-750 bg-forest-950/60 p-3 text-xs">
        <span className="flex items-center gap-1.5 font-bold text-mint-400">
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin text-mint-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
          </svg>
          {t("landing.pipelinePacketsLabel")}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                key: "landing.packetSleep",
                color: "text-mint-300",
                dot: "bg-mint-400",
              },
              {
                key: "landing.packetMeal",
                color: "text-amber-300",
                dot: "bg-amber-400",
              },
              {
                key: "landing.packetBurn",
                color: "text-emerald-300",
                dot: "bg-emerald-400",
              },
              {
                key: "landing.packetRecovery",
                color: "text-blue-300",
                dot: "bg-blue-400",
              },
            ] as const
          ).map((packet, index) => (
            <span
              className={`aivo-packet flex items-center gap-1.5 rounded-full border border-forest-700 bg-forest-850 px-2.5 py-1 font-mono text-[0.6875rem] shadow-sm ${packet.color}`}
              key={packet.key}
              style={{ animationDelay: `${index * 0.5}s` }}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${packet.dot}`}
              />
              {t(packet.key)}
            </span>
          ))}
        </div>
      </div>

      <div className="relative">
        {/* The wire that carries the data from the first node to the last. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[5.5rem] right-[10%] left-[10%] hidden h-8 lg:block"
        >
          <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 800 24">
            <path
              d="M 0 12 L 800 12"
              fill="none"
              stroke="rgba(35, 74, 56, 0.6)"
              strokeLinecap="round"
              strokeWidth="4"
            />
            <path
              className="aivo-flow"
              d="M 0 12 L 800 12"
              fill="none"
              stroke="#10b981"
              strokeDasharray="10 30"
              strokeLinecap="round"
              strokeWidth="2.5"
            />
          </svg>
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-5">
          {nodes.map((node, index) => {
            const isEngine = index === 2;

            return (
              <Reveal
                className={`flex flex-col justify-between rounded-[var(--radius-card)] p-5 shadow-lg transition ${
                  isEngine
                    ? "aivo-core relative border-2 border-mint-400/80 bg-gradient-to-b from-forest-800 to-forest-850 md:col-span-2 lg:col-span-1"
                    : "border border-forest-700/80 bg-forest-850/90 hover:border-mint-500/50"
                }`}
                delay={index * 70}
                key={node.title}
              >
                {isEngine ? (
                  <span className="absolute -top-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-mint-500 px-3 py-0.5 text-[0.625rem] font-extrabold tracking-wide text-forest-900 uppercase shadow">
                    <span aria-hidden="true">⚡</span>
                    {t("landing.node3Badge")}
                  </span>
                ) : null}

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded border border-forest-700 bg-forest-800 px-2 py-0.5 text-[0.625rem] font-bold tracking-wider text-mint-400 uppercase">
                      {node.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${
                        isEngine
                          ? "animate-ping bg-mint-400"
                          : index % 2 === 0
                            ? "animate-pulse bg-emerald-400"
                            : "animate-pulse bg-teal-400"
                      }`}
                    />
                  </div>

                  <div
                    className={`mb-3 flex items-center justify-center rounded-[var(--radius-control)] border text-2xl shadow ${
                      isEngine
                        ? "mx-auto h-14 w-14 bg-mint-500 font-black text-forest-900 shadow-lg shadow-mint-500/40"
                        : "h-12 w-12 border-forest-700 bg-forest-800 text-mint-400"
                    }`}
                  >
                    <span aria-hidden="true">{node.icon}</span>
                  </div>

                  <h4
                    className={`mb-1 text-sm font-bold text-white ${
                      isEngine ? "text-center font-extrabold" : ""
                    }`}
                  >
                    {node.title}
                  </h4>
                  <p
                    className={`text-[0.6875rem] leading-relaxed text-slate-400 ${
                      isEngine ? "text-center text-slate-300" : ""
                    }`}
                  >
                    {node.body}
                  </p>
                </div>

                <div className="mt-3 space-y-1 rounded-[var(--radius-control)] border border-forest-750 bg-forest-900/80 p-2.5 text-[0.625rem]">
                  {node.rows.map((row) => (
                    <div
                      className="flex justify-between gap-2"
                      key={row.label}
                    >
                      <span className={row.muted ? "text-slate-400" : "text-slate-300"}>
                        {row.label}
                      </span>
                      <span
                        className={
                          row.muted
                            ? "font-semibold text-white"
                            : "font-bold text-mint-400"
                        }
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>

      {/* The loop that closes: the result of the day feeds the next day. */}
      <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-[var(--radius-card)] border border-forest-750 bg-forest-950/70 p-3 text-xs sm:flex-row">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-mint-500/20 bg-mint-500/10 text-sm font-bold text-mint-400">
            <span aria-hidden="true">🔄</span>
          </span>
          <p className="text-xs text-slate-300">
            <strong className="text-white">{t("landing.loopTitle")}:</strong>{" "}
            {t("landing.loopBody")}
          </p>
        </div>
        <span className="hidden shrink-0 font-mono text-[0.6875rem] text-mint-400 sm:flex">
          {t("landing.node5LabelShort")}
          <span aria-hidden="true" className="mx-1.5 animate-pulse">
            → → →
          </span>
          {t("landing.node1LabelShort")}
        </span>
      </div>
    </GlassCard>
  );
}

/**
 * How AIVO works.
 *
 * The section tells the story of the loop: AIVO learns the person, builds
 * the plan, and adjusts it with the data of every day. The pipeline diagram
 * is the argument of the section: the loop is closed, not one-way.
 */
export function HowItWorks() {
  const { t } = useLocale();

  return (
    <section
      className="scroll-mt-24 border-b border-forest-800 bg-forest-900 py-20"
      id="how-it-works"
    >
      <Container>
        <div className="mb-12 max-w-2xl">
          <span className="mb-2 block text-xs font-bold tracking-wider text-mint-400 uppercase">
            {t("landing.howItWorksEyebrow")}
          </span>
          <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            {t("landing.howItWorksHeading")}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            {t("landing.howItWorksLead")}
          </p>
        </div>

        <Steps />
        <Pipeline />
      </Container>
    </section>
  );
}
