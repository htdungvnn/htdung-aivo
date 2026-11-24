"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { FoodScan, FoodScanCandidate, MealType } from "@aivo/types";
import {
  confidenceLabels,
  mealTypeLabels,
  portionUnitLabel,
} from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The capture step of the food scan.
 *
 * The photo never leaves the browser in a way the user cannot see: it is
 * previewed, and it is only uploaded when the user asks for an analysis.
 */

export const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The photo picker of the capture step.
 *
 * The slot of the meal is not asked here: the user photographs the dish
 * before he knows when he will eat it, so the slot is chosen at the
 * confirmation.
 */
export function CaptureStep({
  onSubmit,
  isAnalyzing,
}: {
  onSubmit: (file: File) => void;
  isAnalyzing: boolean;
}) {
  const { locale, t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const choose = useCallback((chosen: File | null) => {
    if (!chosen) {
      return;
    }
    setPreviewUrl((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }
      return URL.createObjectURL(chosen);
    });
    setFile(chosen);
  }, []);

  // The browser can hand the file to the input element before React attaches
  // its event handlers, which happens when the user picks a photo before the
  // app has hydrated. The change event is then lost, and the photo would
  // never reach the server.
  //
  // The native change listener is used instead of the React one, because it
  // is attached to the input element itself and therefore never depends on
  // the root container. The input is read once more on mount, so a photo that
  // was picked before the app was ready is picked up as well.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }

    const sync = () => {
      const chosen = input.files?.[0] ?? null;
      if (chosen) {
        choose(chosen);
      }
    };

    sync();
    input.addEventListener("change", sync);
    return () => {
      input.removeEventListener("change", sync);
    };
  }, [choose]);

  return (
    <div>
      <div className="mt-8">
        <label
          className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-2 border-dashed border-line bg-surface p-8 text-center transition-colors hover:border-brand/40"
          data-testid="nutrition-photo-picker"
          htmlFor="nutrition-photo"
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={t("a11y.photoPreview")}
              className="max-h-64 w-full rounded-[var(--radius-card)] object-cover"
              src={previewUrl}
            />
          ) : (
            <>
              <span aria-hidden="true" className="text-4xl">
                📷
              </span>
              <span className="text-base font-semibold text-ink">
                {t("nutrition.takeAPhoto")}
              </span>
              <span className="text-sm text-muted">
                {t("nutrition.takeAPhotoHint")}
              </span>
            </>
          )}
        </label>
        <input
          accept="image/*"
          className="sr-only"
          data-testid="nutrition-photo-input"
          id="nutrition-photo"
          ref={inputRef}
          type="file"
        />
      </div>

      <button
        className="mt-6 w-full rounded-full bg-accent px-7 py-4 text-center text-base font-semibold text-accent-ink transition-colors hover:bg-accent-soft disabled:opacity-60"
        data-testid="nutrition-analyze"
        disabled={!file || isAnalyzing}
        onClick={() => {
          if (file) {
            onSubmit(file);
          }
        }}
        type="button"
      >
        {isAnalyzing
          ? t("nutrition.lookingAtYourMeal")
          : t("nutrition.analyzeMyMeal")}
      </button>

      <p className="mt-4 text-sm leading-relaxed text-muted">
        {t("nutrition.photoDiscarded")}
      </p>
    </div>
  );
}

/**
 * A candidate the user can adjust before confirming the meal.
 */
export type EditableCandidate = {
  id: string;
  /**
   * The id of the curated food the candidate resolved to, when there is one.
   *
   * The id is sent back with the confirmation, so the diary takes the
   * nutrition of the meal from the curated library instead of from the
   * client.
   */
  foodId: string | null;
  name: string;
  grams: number;
  amount: { value: number; unit: "GRAM" | "PIECE" | "BOWL" | "PLATE" | "CUP" };
  confidence: FoodScanCandidate["confidence"];
};

/**
 * The portion editor of a candidate.
 *
 * The field keeps its own text state, so the user can clear it and type a new
 * number without the value snapping back to the old one.
 */
function GramsInput({
  candidate,
  onGramsChange,
}: {
  candidate: EditableCandidate;
  onGramsChange: (id: string, grams: number) => void;
}) {
  const { locale, t } = useLocale();
  const [text, setText] = useState(String(candidate.grams));
  const [lastCommitted, setLastCommitted] = useState(candidate.grams);

  // The value of the candidate can change from the outside, for example when
  // the scan is refreshed.
  useEffect(() => {
    if (candidate.grams !== lastCommitted) {
      setText(String(candidate.grams));
      setLastCommitted(candidate.grams);
    }
  }, [candidate.grams, lastCommitted]);

  return (
    <label className="mt-4 flex items-center gap-3">
      <span className="text-sm font-semibold text-muted">
        {t("nutrition.portion")}
      </span>
      <input
        aria-label={t("a11y.portionOf", { name: candidate.name })}
        className="min-h-12 w-28 rounded-[var(--radius-control)] border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-brand"
        data-testid={`nutrition-grams-${candidate.id}`}
        inputMode="numeric"
        min={1}
        onBlur={() => {
          const parsed = Number.parseInt(text, 10);
          if (
            Number.isFinite(parsed) &&
            parsed > 0 &&
            parsed !== lastCommitted
          ) {
            setLastCommitted(parsed);
            onGramsChange(candidate.id, parsed);
          } else if (!Number.isFinite(parsed) || parsed <= 0) {
            setText(String(lastCommitted));
          }
        }}
        onChange={(event) => {
          const next = event.target.value.replace(/[^\d]/g, "");
          setText(next);

          const parsed = Number.parseInt(next, 10);
          if (Number.isFinite(parsed) && parsed > 0) {
            setLastCommitted(parsed);
            onGramsChange(candidate.id, parsed);
          }
        }}
        type="text"
        value={text}
      />
      <span className="text-sm text-muted">
        {portionUnitLabel(candidate.amount.unit, locale)}
      </span>
    </label>
  );
}

/**
 * The confirmation step.
 *
 * The scan is never logged before the user confirms it, so this step is the
 * only place where a scanned meal becomes a diary entry.
 */
export function ConfirmStep({
  scan,
  candidates,
  mealType,
  onMealTypeChange,
  onGramsChange,
  onRemove,
  onConfirm,
  isSaving,
}: {
  scan: FoodScan;
  candidates: EditableCandidate[];
  /** The slot the meal will be logged in. */
  mealType: MealType;
  onMealTypeChange: (mealType: MealType) => void;
  onGramsChange: (id: string, grams: number) => void;
  onRemove: (id: string) => void;
  onConfirm: () => void;
  isSaving: boolean;
}) {
  const { locale, t } = useLocale();
  const needsReview = scan.confidence !== "HIGH";
  const confidence = confidenceLabels(locale);
  const mealLabels = mealTypeLabels(locale);

  return (
    <div>
      {/*
        The slot of the meal.

        The user photographs the dish before he knows when he will eat it, so
        the slot is chosen after the analysis and not before the photo. The
        picker is the first thing on the confirmation, because the slot
        decides where the meal lands in the diary.
      */}
      <fieldset>
        <legend className="text-sm font-semibold text-muted">
          {t("nutrition.whichMealIsThis")}
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {MEAL_SLOTS.map((slot) => (
            <button
              aria-pressed={mealType === slot}
              className={`min-h-12 rounded-[var(--radius-control)] border px-5 text-[0.9375rem] font-semibold transition-colors ${
                mealType === slot
                  ? "border-brand bg-mist text-brand"
                  : "border-line bg-surface text-muted hover:border-brand/40"
              }`}
              data-testid={`nutrition-meal-slot-${slot.toLowerCase()}`}
              key={slot}
              onClick={() => onMealTypeChange(slot)}
              type="button"
            >
              {mealLabels[slot]}
            </button>
          ))}
        </div>
      </fieldset>

      {needsReview ? (
        <div
          className="rounded-[var(--radius-card)] border border-line bg-mist p-5"
          data-testid="nutrition-review-notice"
          role="status"
        >
          <p className="text-sm font-semibold text-brand">
            {confidence[scan.confidence]}
          </p>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-brand/80">
            {t("nutrition.checkPortions")}
          </p>
        </div>
      ) : null}

      <ul className="mt-6 flex flex-col gap-3">
        {candidates.map((candidate) => (
          <li
            className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
            data-testid={`nutrition-candidate-${candidate.id}`}
            key={candidate.id}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[1.0625rem] font-semibold text-ink">
                  {candidate.name}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {confidence[candidate.confidence]}
                </p>
              </div>
              <button
                aria-label={t("a11y.removeFood", { name: candidate.name })}
                className="shrink-0 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:border-danger/40 hover:text-danger"
                onClick={() => onRemove(candidate.id)}
                type="button"
              >
                {t("common.remove")}
              </button>
            </div>

            <GramsInput candidate={candidate} onGramsChange={onGramsChange} />
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-[var(--radius-card)] border border-line bg-surface p-5">
        <p className="text-sm font-semibold text-muted">
          {t("nutrition.estimatedForThisMeal")}
        </p>
        <p
          className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink"
          data-testid="nutrition-scan-estimate"
        >
          {formatNumber(locale, scan.estimatedNutrition.calories)} kcal
        </p>
        <p className="mt-1 text-[0.9375rem] text-muted">
          {formatNumber(locale, scan.estimatedNutrition.protein)}g protein ·{" "}
          {formatNumber(locale, scan.estimatedNutrition.carbohydrates)}g carbs ·{" "}
          {formatNumber(locale, scan.estimatedNutrition.fat)}g fat
        </p>
      </div>

      <button
        className="mt-6 w-full rounded-full bg-brand-surface px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        data-testid="nutrition-confirm"
        disabled={isSaving || candidates.length === 0}
        onClick={onConfirm}
        type="button"
      >
        {isSaving ? t("common.saving") : t("nutrition.logThisMeal")}
      </button>
    </div>
  );
}
