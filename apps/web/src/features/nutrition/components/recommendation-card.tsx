"use client";

import type { MealRecommendation, RecommendationReason } from "@aivo/types";
import { recommendationReasonLabels } from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * A recommendation card.
 *
 * Every recommendation explains why it is here, because a suggestion the user
 * cannot judge is a suggestion the user will not trust.
 */
export function RecommendationCard({
  recommendation,
  onChoose,
}: {
  recommendation: MealRecommendation;
  onChoose?: (recommendation: MealRecommendation) => void;
}) {
  const { locale, t } = useLocale();
  const reasonLabels = recommendationReasonLabels(locale);

  return (
    <li
      className="rounded-[var(--radius-card)] border border-line bg-surface p-6"
      data-testid={`nutrition-recommendation-${recommendation.id}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[1.125rem] font-bold tracking-[-0.02em] text-ink">
            {recommendation.name}
          </p>
          <p className="mt-1 text-sm text-muted">
            {t("nutrition.kcalAndProtein", {
              calories: formatNumber(locale, recommendation.nutrition.calories),
              protein: formatNumber(locale, recommendation.nutrition.protein),
            })}
          </p>
        </div>
        {recommendation.price ? (
          <p className="shrink-0 text-right text-sm font-semibold text-ink">
            {formatNumber(locale, recommendation.price.amount)} ₫
            <span className="block text-xs font-normal text-muted">
              {t("nutrition.estimate")}
            </span>
          </p>
        ) : null}
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {recommendation.reasons.map((reason) => (
          <li
            className="rounded-full bg-mist px-3 py-1.5 text-xs font-semibold text-brand"
            data-testid="nutrition-recommendation-reason"
            key={reason}
          >
            {reasonLabels[reason as RecommendationReason]}
          </li>
        ))}
      </ul>

      <p className="mt-3 text-sm text-muted">
        {t("nutrition.minToPrepare", {
          minutes: formatNumber(locale, recommendation.prepMinutes),
        })}
      </p>

      {onChoose ? (
        <button
          className="mt-5 w-full rounded-full border border-brand/30 px-6 py-3 text-sm font-semibold text-brand transition-colors hover:bg-mist"
          data-testid={`nutrition-recommendation-choose-${recommendation.id}`}
          onClick={() => onChoose(recommendation)}
          type="button"
        >
          {t("nutrition.logThisMeal")}
        </button>
      ) : null}
    </li>
  );
}
