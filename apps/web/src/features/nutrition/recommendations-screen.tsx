"use client";

import { useLocale } from "@/src/features/settings/locale-provider";

import { RecommendationPanel } from "./components/recommendation-panel";

/**
 * The recommendation screen.
 *
 * The server knows the targets, the consumed nutrition and the preferences of
 * the user. The client only sends the filters the user chose.
 *
 * The panel is shared with the Meals destination, so the two screens never
 * say one thing about the same dish.
 */
export function RecommendationsScreen() {
  const { t } = useLocale();

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("nutrition.whatShouldIEat")}
        </h1>

        <RecommendationPanel />
      </div>
    </div>
  );
}
