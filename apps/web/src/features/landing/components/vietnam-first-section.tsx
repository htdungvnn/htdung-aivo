"use client";

import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * Vietnam-first.
 *
 * The section states the product direction without claiming a nutrition
 * database that does not exist yet. What it does claim is concrete: these
 * are the meals that make generic tracking apps give up, and AIVO is being
 * built to handle them.
 */
export function VietnamFirstSection() {
  const { t } = useLocale();

  const meals = [
    { dish: t("landing.mealPhoBo"), detail: t("landing.mealPhoBoDetail") },
    { dish: t("landing.mealComTam"), detail: t("landing.mealComTamDetail") },
    { dish: t("landing.mealBanhMi"), detail: t("landing.mealBanhMiDetail") },
    { dish: t("landing.mealBunBo"), detail: t("landing.mealBunBoDetail") },
    { dish: t("landing.mealComNha"), detail: t("landing.mealComNhaDetail") },
  ];

  return (
    <section className="bg-surface py-16 lg:py-24">
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <SectionHeader
              eyebrow={t("landing.vietnamFirstEyebrow")}
              heading={t("landing.vietnamFirstHeading")}
              lead={t("landing.vietnamFirstLead")}
            />

            <Reveal className="mt-6">
              <p className="max-w-[44ch] text-[0.9375rem] leading-[1.7] text-muted">
                {t("landing.vietnamFirstBody")}
              </p>
            </Reveal>
          </div>

          <Reveal delay={120}>
            <ul className="grid gap-3">
              {meals.map((meal, index) => (
                <li
                  className={`flex flex-col gap-1 rounded-[var(--radius-card)] border px-6 py-5 sm:flex-row sm:items-baseline sm:gap-6 ${
                    index === 0
                      ? "border-brand/25 bg-brand-surface text-white"
                      : "border-line bg-canvas text-ink"
                  }`}
                  key={meal.dish}
                >
                  <p className="shrink-0 text-lg font-bold tracking-[-0.02em] sm:w-32">
                    {meal.dish}
                  </p>
                  <p
                    className={`text-[0.9375rem] leading-[1.6] ${
                      index === 0 ? "text-white/80" : "text-muted"
                    }`}
                  >
                    {meal.detail}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
