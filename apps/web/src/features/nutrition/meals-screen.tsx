"use client";

import Link from "next/link";

import { useLocale } from "@/src/features/settings/locale-provider";

import { RecommendationPanel } from "./components/recommendation-panel";

/**
 * The Meals destination of the web app.
 *
 * The destination answers the question "what should I eat today?". It opens
 * on the AI menu: the user gives a budget and a preparation time, and the
 * server answers the dishes that fit those constraints and the goals of the
 * user.
 *
 * The plan the user already built lives one tap below: the plan of the week,
 * the meals the user swapped and the meals the user completed.
 *
 * The Mobile app answers the same question the same way, so the two clients
 * never send the user to two different places for the same answer.
 */
export function MealsScreen() {
  const { t } = useLocale();

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header>
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("nutrition.aiMenu.title")}
          </h1>
          <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
            {t("nutrition.aiMenu.subtitle")}
          </p>
        </header>

        <RecommendationPanel />

        <section className="rounded-[var(--radius-panel)] border border-line bg-surface p-6">
          <p className="text-[0.9375rem] leading-relaxed text-muted">
            {t("nutrition.buildPlanHint")}
          </p>

          <Link
            className="mt-4 inline-flex rounded-full border border-brand/30 px-6 py-3 text-sm font-semibold text-brand transition-colors hover:bg-mist"
            data-testid="meals-open-plan"
            href="/plan/nutrition/meal-plan"
          >
            {t("nutrition.mealPlan")}
          </Link>
        </section>
      </div>
    </div>
  );
}
