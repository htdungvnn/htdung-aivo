"use client";

import { DayExplorer } from "./day-explorer";
import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * Nutrition and training.
 *
 * The two cards sit side by side and answer to one choice of day, because
 * the point of the section is that they are connected. Nothing in AIVO is
 * optimised in isolation.
 */
export function NutritionTrainingSection() {
  const { t } = useLocale();

  return (
    <section className="py-16 lg:py-24" id="features">
      <Container>
        <SectionHeader
          eyebrow={t("landing.nutritionTrainingEyebrow")}
          heading={t("landing.nutritionTrainingHeading")}
          lead={t("landing.nutritionTrainingLead")}
        />

        <Reveal className="mt-12">
          <DayExplorer />
        </Reveal>
      </Container>
    </section>
  );
}
