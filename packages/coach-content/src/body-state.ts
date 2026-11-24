/**
 * The view model of the body state.
 *
 * The overview of the Coach shows the state of the body as a ring and as a
 * few tiles. The values come from the body state the server calculated, and
 * this module only arranges them for the screen: it converts a score out of
 * a hundred into a share, and it names the tiles.
 *
 * The module never calculates a metric of its own. A score that is missing
 * stays missing, so a day without data never reads as a day at zero.
 */

import type { BodyState, ReadinessCategory } from "@aivo/types";

/**
 * One tile of the body state.
 */
export type BodyStateTile = {
  /** The id of the tile, the key of its label in the dictionary. */
  id: "recovery" | "fatigue" | "quality" | "confidence";
  /** The value of the tile, already in the unit of the tile. */
  value: number | null;
  /**
   * The share the tile fills, from 0 to 1.
   *
   * The share is `null` when the value is missing. The fatigue score is
   * inverted: a high fatigue is a low readiness, so its share is the
   * opposite of its value.
   */
  progress: number | null;
};

/**
 * The body state, as the overview of the Coach shows it.
 */
export type BodyStateView = {
  /** The score of the readiness, from 0 to 100. */
  readinessScore: number | null;
  /**
   * The share the readiness ring fills, from 0 to 1.
   *
   * The value is `null` when the score is missing.
   */
  readinessProgress: number | null;
  /** The category the readiness is presented with. */
  readiness: ReadinessCategory;
  /** The tiles of the state. */
  tiles: BodyStateTile[];
  /** The calories the user has left today. */
  remainingCalories: number | null;
  /** The protein the user is still missing today. */
  remainingProteinGrams: number | null;
  /**
   * The main factors that shaped the state.
   *
   * The factors are ids of the rules of the engine, not sentences: the
   * dictionary holds the words, so the card reads the same in both
   * languages.
   */
  factors: readonly string[];
};

/**
 * The share of a score out of a hundred.
 *
 * The value is `null` when the score is missing: a missing score is not a
 * score of zero.
 */
function shareOfHundred(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }

  return Math.max(0, Math.min(1, value / 100));
}

/**
 * The body state, as the overview of the Coach shows it.
 */
export function bodyStateView(
  bodyState: BodyState | null,
): BodyStateView | null {
  if (!bodyState) {
    return null;
  }

  const fatigueProgress = shareOfHundred(bodyState.fatigueScore);

  return {
    readinessScore: bodyState.readinessScore,
    readinessProgress: shareOfHundred(bodyState.readinessScore),
    readiness: bodyState.readiness,
    tiles: [
      {
        id: "recovery",
        value: bodyState.recoveryScore,
        progress: shareOfHundred(bodyState.recoveryScore),
      },
      {
        // The fatigue is a cost: a high fatigue fills the tile less, so the
        // four tiles of the card all answer the same question.
        id: "fatigue",
        value: bodyState.fatigueScore,
        progress:
          fatigueProgress === null
            ? null
            : Math.round((1 - fatigueProgress) * 100) / 100,
      },
      {
        id: "quality",
        value: bodyState.movementQualityScore,
        progress: shareOfHundred(bodyState.movementQualityScore),
      },
      {
        id: "confidence",
        value: Math.round(bodyState.confidence * 100),
        progress:
          Number.isFinite(bodyState.confidence)
            ? Math.max(0, Math.min(1, bodyState.confidence))
            : null,
      },
    ],
    remainingCalories: bodyState.nutrition.remainingCalories,
    remainingProteinGrams: bodyState.nutrition.remainingProteinGrams,
    factors: bodyState.factors,
  };
}
