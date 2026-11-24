"use client";

import { useEffect, useState } from "react";

import type { MealImage, MealRecommendation, RecommendationReason } from "@aivo/types";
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

      {/*
        The picture of the dish. It comes from the catalog of the library and
        it is `null` while the dish has none, so the placeholder shows
        instead of a broken image.
      */}
      <RecommendationImage
        image={recommendation.image}
        name={recommendation.name}
      />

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

/**
 * The picture of a suggested dish.
 *
 * The picture is an asset of the product: it lives in the bucket of the
 * media and its address is public, so the client loads it directly and never
 * asks the API for it. The picture of a dish of the library is the same for
 * every user, so it never carries the session of the user.
 *
 * A dish without a picture shows a placeholder instead of a broken image: the
 * library grows one picture at a time, and a dish is a valid suggestion
 * before it has a picture.
 */
function RecommendationImage({
  image,
  name,
}: {
  /** The picture of the dish, or `null` when it has none. */
  image: MealImage | null;
  /** The name of the dish, used as the alternative text of the picture. */
  name: string;
}) {
  const { t } = useLocale();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image?.url]);

  if (!image || failed) {
    return (
      <div
        aria-label={t("nutrition.mealPhotoPlaceholder")}
        className="mt-4 flex h-36 w-full items-center justify-center rounded-[var(--radius-card)] bg-mist text-muted"
        data-testid="nutrition-recommendation-image-placeholder"
      >
        <span aria-hidden="true" className="text-2xl">
          🍽
        </span>
      </div>
    );
  }

  return (
    // The picture is a plain image: its address is public, so no session and
    // no authorization are needed to load it.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={name}
      className="mt-4 h-36 w-full rounded-[var(--radius-card)] object-cover"
      data-testid="nutrition-recommendation-image"
      height={144}
      onError={() => setFailed(true)}
      src={image.url}
      width={576}
    />
  );
}
