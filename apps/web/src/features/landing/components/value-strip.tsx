"use client";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The connected value strip.
 *
 * It states the whole product in one line: four inputs, one plan. It sits
 * directly under the hero so the visitor learns the product model before
 * reading a single detail.
 *
 * The four inputs are peers, not steps, so they carry no numbering — only
 * the flow into the plan is numbered.
 */
export function ValueStrip() {
  const { t } = useLocale();

  const inputs = [
    { label: t("landing.inputNutrition"), detail: t("landing.inputNutritionDetail") },
    { label: t("landing.inputTraining"), detail: t("landing.inputTrainingDetail") },
    { label: t("landing.inputProgress"), detail: t("landing.inputProgressDetail") },
    { label: t("landing.inputAiCoach"), detail: t("landing.inputAiCoachDetail") },
  ];

  return (
    <section className="border-y border-line/70 bg-surface/60" id="features">
      <Container className="py-12 lg:py-16">
        <h2 className="aivo-headline max-w-[22ch] text-[1.5rem] leading-[1.2] font-extrabold tracking-[-0.03em] text-ink sm:text-[1.875rem]">
          {t("landing.valueStripHeading")}
        </h2>

        <Reveal>
          <div className="grid items-end gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <ul className="grid gap-6 sm:grid-cols-2">
              {inputs.map((input) => (
                <li key={input.label}>
                  <p className="text-lg font-bold tracking-[-0.02em] text-ink">
                    {input.label}
                  </p>
                  <p className="mt-1 text-[0.9375rem] text-muted">
                    {input.detail}
                  </p>
                </li>
              ))}
            </ul>

            <div
              className="flex items-center gap-3 lg:flex-col"
              aria-hidden="true"
            >
              <span className="h-px w-10 bg-line lg:h-10 lg:w-px" />
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-xs font-bold text-lime-ink">
                &#8595;
              </span>
              <span className="h-px w-10 bg-line lg:h-10 lg:w-px" />
            </div>

            <div className="rounded-[var(--radius-card)] bg-brand-surface px-6 py-7 text-center lg:text-left">
              <p className="text-[0.9375rem] font-semibold text-lime-soft">
                {t("landing.theResult")}
              </p>
              <p className="mt-2 text-xl font-extrabold tracking-[-0.02em] text-white sm:text-2xl">
                {t("landing.oneAdaptivePlan")}
              </p>
              <p className="mt-2 text-[0.9375rem] leading-[1.6] text-white/80">
                {t("landing.oneAdaptivePlanDetail")}
              </p>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
