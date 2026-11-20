"use client";

import { useEffect, useState } from "react";

import { useLocale } from "@/src/features/settings/locale-provider";

import { mealPhotoUrl } from "../api";

/**
 * The photo of a meal.
 *
 * The photo is never a public URL: the API checks the session and the
 * ownership of the meal, so the request carries the session cookie. A meal
 * without a photo, a photo of a plan that does not carry the feature, or a
 * photo that was already deleted after a month, shows the placeholder.
 */
export type MealPhotoProps = {
  /** The id of the meal. */
  mealId: string;
  /** True when the meal has a photo to show. */
  hasPhoto: boolean;
  /** The size of the photo in pixels. */
  size?: number;
  /** The test id of the photo. */
  testID?: string;
};

export function MealPhoto({
  mealId,
  hasPhoto,
  size = 64,
  testID,
}: MealPhotoProps) {
  const { t } = useLocale();
  const [failed, setFailed] = useState(false);

  // A new meal starts over: the photo of the previous one never shows for
  // another meal.
  useEffect(() => {
    setFailed(false);
  }, [mealId]);

  if (!hasPhoto || failed) {
    return (
      <PhotoPlaceholder
        label={t("nutrition.mealPhotoPlaceholder")}
        size={size}
        testID={testID}
      />
    );
  }

  return (
    // The photo is a plain image: the session cookie is sent with the
    // request, and the API decides whether it answers with the bytes.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={t("nutrition.mealPhotoLabel")}
      className="object-cover"
      data-testid={testID}
      height={size}
      onError={() => setFailed(true)}
      src={mealPhotoUrl(mealId)}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size / 4),
      }}
      width={size}
    />
  );
}

/**
 * The placeholder of a meal without a photo.
 */
function PhotoPlaceholder({
  label,
  size,
  testID,
}: {
  label: string;
  size: number;
  testID?: string;
}) {
  return (
    <div
      aria-label={label}
      className="flex items-center justify-center bg-mist text-muted"
      data-testid={testID ? `${testID}-placeholder` : undefined}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size / 4),
      }}
    >
      <span aria-hidden="true" className="text-xs">
        🍽
      </span>
    </div>
  );
}
