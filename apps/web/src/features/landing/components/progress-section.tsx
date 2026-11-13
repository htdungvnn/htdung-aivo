"use client";

import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

const WEIGHT_POINTS = [
  { week: "W1", value: 78 },
  { week: "W4", value: 76.4 },
  { week: "W7", value: 74.6 },
  { week: "W9", value: 73.2 },
  { week: "W12", value: 72.2 },
] as const;

/**
 * The progress chart.
 *
 * The line is drawn with an animated stroke so the visitor sees the trend
 * being tracked over time rather than being shown a static picture. The
 * chart keeps a fixed aspect ratio so the line never distorts.
 */
function WeightChart() {
  const min = 71;
  const max = 79;
  const width = 560;
  const height = 220;
  const padding = { top: 18, right: 16, bottom: 30, left: 38 };

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const points = WEIGHT_POINTS.map((point, index) => ({
    ...point,
    x: padding.left + (plotWidth / (WEIGHT_POINTS.length - 1)) * index,
    y: padding.top + ((max - point.value) / (max - min)) * plotHeight,
  }));

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <svg
      aria-hidden="true"
      className="mt-6 h-auto w-full text-brand"
      fill="none"
      viewBox={`0 0 ${width} ${height}`}
    >
      {[72, 74, 76, 78].map((value) => {
        const y = padding.top + ((max - value) / (max - min)) * plotHeight;
        return (
          <g key={value}>
            <line
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="1"
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
            />
            <text
              fill="currentColor"
              fillOpacity="0.45"
              fontSize="12"
              textAnchor="end"
              x={padding.left - 10}
              y={y + 4}
            >
              {value}
            </text>
          </g>
        );
      })}

      <path
        className="aivo-draw"
        d={line}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />

      {points.map((point) => (
        <g key={point.week}>
          <circle cx={point.x} cy={point.y} fill="currentColor" r="5" />
          <text
            fill="currentColor"
            fillOpacity="0.45"
            fontSize="12"
            textAnchor="middle"
            x={point.x}
            y={height - 8}
          >
            {point.week}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * The progress section.
 *
 * The chart leads with weight because that is the number people recognise,
 * but the supporting signals are what AIVO actually uses. The section is
 * about understanding the change, not about a single value.
 */
export function ProgressSection() {
  const { t } = useLocale();

  const signals = [
    { label: t("landing.consistency"), value: 86, display: "86%" },
    { label: t("landing.workouts"), value: 34, display: "34" },
    { label: t("landing.proteinGoal"), value: 81, display: "81%" },
  ];

  const detailTabs = [
    t("landing.body"),
    t("landing.nutrition"),
    t("landing.training"),
    t("landing.habits"),
  ];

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
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <article className="rounded-[var(--radius-panel)] border border-line bg-canvas p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[0.9375rem] font-semibold text-brand/70">
                    {t("landing.yourProgress")}
                  </p>
                  <p className="mt-2 text-lg font-bold tracking-[-0.02em] text-ink">
                    {t("landing.weightInKg")}{" "}
                    <span className="font-medium text-muted">
                      {t("landing.weightInKgUnit")}
                    </span>
                  </p>
                </div>
                <span className="rounded-full bg-mist px-3 py-1.5 text-[0.8125rem] font-semibold text-brand">
                  {t("landing.last12Weeks")}
                </span>
              </div>

              <WeightChart />

              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-[2rem] leading-none font-extrabold tracking-[-0.03em] text-brand tabular-nums">
                  -5.8 kg
                </span>
                <span className="text-[0.9375rem] text-muted">
                  {t("landing.over12Weeks")}
                </span>
              </div>

              <dl className="mt-8 grid gap-5 border-t border-line pt-6 sm:grid-cols-3">
                {signals.map((signal) => (
                  <div key={signal.label}>
                    <dt className="text-[0.8125rem] text-muted">
                      {signal.label}
                    </dt>
                    <dd className="mt-1 text-xl font-bold tracking-[-0.02em] text-ink tabular-nums">
                      {signal.display}
                    </dd>
                    <div
                      aria-hidden="true"
                      className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-mist"
                    >
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${signal.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </dl>
            </article>

            <div className="grid gap-5">
              <ul className="grid grid-cols-2 gap-3">
                {detailTabs.map((tab, index) => (
                  <li
                    className={`rounded-[var(--radius-card)] border p-5 ${
                      index === 0
                        ? "border-brand/25 bg-mist"
                        : "border-line bg-canvas"
                    }`}
                    key={tab}
                  >
                    <p className="text-[0.9375rem] font-bold tracking-[-0.01em] text-ink">
                      {tab}
                    </p>
                    <p className="mt-1 text-[0.8125rem] text-brand/70">
                      {index === 0
                        ? t("landing.weightAndMeasurements")
                        : t("landing.trendsOverTime")}
                    </p>
                  </li>
                ))}
              </ul>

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
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
