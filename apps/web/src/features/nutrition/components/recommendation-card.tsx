import type { MealRecommendation, RecommendationReason } from "@aivo/types";
import { RECOMMENDATION_REASON_LABELS } from "@aivo/nutrition-content";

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
  return (
    <li
      className="rounded-[1.5rem] border border-line bg-surface p-6"
      data-testid={`nutrition-recommendation-${recommendation.id}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[1.125rem] font-bold tracking-[-0.02em] text-ink">
            {recommendation.name}
          </p>
          <p className="mt-1 text-sm text-muted">
            {recommendation.nutrition.calories.toLocaleString("en-US")} kcal ·{" "}
            {recommendation.nutrition.protein}g protein
          </p>
        </div>
        {recommendation.price ? (
          <p className="shrink-0 text-right text-sm font-semibold text-ink">
            {recommendation.price.amount.toLocaleString("en-US")} ₫
            <span className="block text-xs font-normal text-muted">
              estimate
            </span>
          </p>
        ) : null}
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {recommendation.reasons.map((reason) => (
          <li
            className="rounded-full bg-mist px-3 py-1.5 text-xs font-semibold text-forest"
            data-testid="nutrition-recommendation-reason"
            key={reason}
          >
            {RECOMMENDATION_REASON_LABELS[reason as RecommendationReason]}
          </li>
        ))}
      </ul>

      <p className="mt-3 text-sm text-muted">
        {recommendation.prepMinutes} min to prepare
      </p>

      {onChoose ? (
        <button
          className="mt-5 w-full rounded-full border border-forest/30 px-6 py-3 text-sm font-semibold text-forest transition-colors hover:bg-mist"
          data-testid={`nutrition-recommendation-choose-${recommendation.id}`}
          onClick={() => onChoose(recommendation)}
          type="button"
        >
          Log this meal
        </button>
      ) : null}
    </li>
  );
}
