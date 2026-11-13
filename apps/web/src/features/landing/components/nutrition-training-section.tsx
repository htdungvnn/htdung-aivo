"use client";

import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";
import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * Nutrition and training.
 *
 * The two cards sit side by side and are connected by a line, because the
 * point of the section is that they are connected. Nothing in AIVO is
 * optimised in isolation.
 */
export function NutritionTrainingSection() {
  const { locale, t } = useLocale();

  const macros = [
    { label: t("landing.protein"), current: 92, target: 120, unit: "g" },
    { label: t("landing.carbs"), current: 154, target: 210, unit: "g" },
    { label: t("landing.fat"), current: 44, target: 60, unit: "g" },
  ];

  return (
    <section className="py-16 lg:py-24">
      <Container>
        <SectionHeader
          eyebrow={t("landing.nutritionTrainingEyebrow")}
          heading={t("landing.nutritionTrainingHeading")}
          lead={t("landing.nutritionTrainingLead")}
        />

        <Reveal className="mt-12">
          <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6">
            <article className="flex flex-col rounded-[var(--radius-panel)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]">
              <p className="text-[0.9375rem] font-semibold text-brand/70">
                {t("landing.nutrition")}
              </p>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-[2rem] leading-none font-extrabold tracking-[-0.03em] text-ink tabular-nums">
                  {formatNumber(locale, 1420)}
                </span>
                <span className="text-base font-medium text-muted tabular-nums">
                  / {formatNumber(locale, 1840)} kcal
                </span>
              </div>

              <div
                aria-hidden="true"
                className="mt-4 h-2.5 overflow-hidden rounded-full bg-mist"
              >
                <div className="h-full w-[77%] rounded-full bg-brand" />
              </div>

              <dl className="mt-7 space-y-3.5">
                {macros.map((macro) => (
                  <div
                    className="flex items-baseline justify-between gap-4"
                    key={macro.label}
                  >
                    <dt className="text-[0.9375rem] text-muted">
                      {macro.label}
                    </dt>
                    <dd className="text-[0.9375rem] font-semibold text-ink tabular-nums">
                      {formatNumber(locale, macro.current)} /{" "}
                      {formatNumber(locale, macro.target)}
                      {macro.unit}
                    </dd>
                  </div>
                ))}
              </dl>

              <span className="mt-7 inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-[0.875rem] font-semibold text-brand">
                <span aria-hidden="true" className="text-base leading-none">
                  +
                </span>
                {t("landing.addMeal")}
              </span>
            </article>

            <div
              aria-hidden="true"
              className="flex items-center justify-center lg:flex-col"
            >
              <span className="h-px w-12 bg-line lg:h-12 lg:w-px" />
              <span className="my-2 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-canvas text-sm text-brand">
                &#8646;
              </span>
              <span className="h-px w-12 bg-line lg:h-12 lg:w-px" />
            </div>

            <article className="flex flex-col rounded-[var(--radius-panel)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]">
              <p className="text-[0.9375rem] font-semibold text-brand/70">
                {t("landing.todaysWorkout")}
              </p>

              <h3 className="mt-4 text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em] text-ink">
                {t("landing.upperBody")}
              </h3>

              <dl className="mt-5 space-y-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">
                    {t("landing.exercises")}
                  </dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink">7</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">
                    {t("landing.duration")}
                  </dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink">
                    ~42 min
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">
                    {t("landing.intensity")}
                  </dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink">
                    {t("landing.intensityMedium")}
                  </dd>
                </div>
              </dl>

              <span className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-brand-surface px-5 py-2.5 text-[0.9375rem] font-semibold text-white">
                {t("landing.startWorkout")}
              </span>
            </article>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
