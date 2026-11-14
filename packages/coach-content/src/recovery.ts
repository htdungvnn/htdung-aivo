/**
 * The recovery estimate.
 *
 * The recovery is an estimate of how ready the user is for the next session.
 * It is never a medical assessment, and it always carries the factors that
 * shaped it and the inputs it could not use.
 */

import type { ReadinessCategory } from "@aivo/types";

/** The inputs the recovery estimate can use. */
export type RecoveryInputs = {
  /** The load of the session, in arbitrary units. */
  sessionLoad: number;
  /** The hours since the last session of the same muscle family. */
  hoursSinceLastSession: number | null;
  /** How sore the user reported to be, from 1 to 10. */
  soreness: number | null;
  /** How energetic the user reported to be, from 1 to 10. */
  energy: number | null;
  /** The hours of sleep of the last night. */
  sleepHours: number | null;
  /** How much of the protein target is still missing, in grams. */
  proteinRemainingGrams: number | null;
  /** How many calories are still missing for the day. */
  caloriesRemaining: number | null;
  /** Whether the user followed the nutrition plan of the day. */
  nutritionOnTrack: boolean | null;
};

/** The recovery estimate of the user. */
export type RecoveryEstimate = {
  /** The recovery score, from 0 to 100. */
  score: number;
  /** The category the recovery is presented with. */
  category: ReadinessCategory;
  /** The main factors that shaped the estimate. */
  factors: string[];
  /** The inputs the estimate could not use. */
  missingInputs: string[];
  /** How much the estimate can be trusted, from 0 to 1. */
  confidence: number;
};

/** The base recovery of a rested user. */
const BASE_RECOVERY = 100;

/** The penalty of a heavy session, at the maximum load. */
const LOAD_PENALTY_MAX = 35;

/** The load at which the penalty reaches its maximum. */
const LOAD_REFERENCE = 500;

/** The penalty of the reported soreness, at the maximum value. */
const SORENESS_PENALTY_MAX = 15;

/** The penalty of a short night, at the minimum number of hours. */
const SLEEP_PENALTY_MAX = 20;

/** The number of hours of sleep the estimate expects. */
const SLEEP_REFERENCE_HOURS = 8;

/** The penalty of a missing protein target. */
const PROTEIN_PENALTY_MAX = 10;

/** The penalty of a low energy level, at the minimum value. */
const ENERGY_PENALTY_MAX = 10;

/** The penalty per hour since the last session of the same muscle family. */
const RECENT_LOAD_PENALTY_PER_HOUR = 4;

/**
 * The thresholds of the readiness categories.
 *
 * The categories are what the user reads. The score stays internal.
 */
const CATEGORY_THRESHOLDS: { minimum: number; category: ReadinessCategory }[] =
  [
    { minimum: 80, category: "READY" },
    { minimum: 65, category: "MOSTLY_READY" },
    { minimum: 45, category: "MODERATE_RECOVERY_NEEDED" },
    { minimum: 0, category: "RECOVERY_RECOMMENDED" },
  ];

/**
 * Map a score onto a readiness category.
 */
export function readinessCategory(score: number): ReadinessCategory {
  const match = CATEGORY_THRESHOLDS.find(
    (threshold) => score >= threshold.minimum,
  );

  return match?.category ?? "RECOVERY_RECOMMENDED";
}

/**
 * Estimate the recovery of the user.
 *
 * The estimate subtracts the load of the recent training, the reported
 * soreness, a short night and a missing nutrition target from the base
 * recovery. Every penalty is clamped, so a strange input can never produce a
 * score outside of the range.
 */
export function estimateRecovery(
  inputs: RecoveryInputs,
): RecoveryEstimate {
  const factors: string[] = [];
  const missingInputs: string[] = [];

  let score = BASE_RECOVERY;

  const loadPenalty = Math.min(
    LOAD_PENALTY_MAX,
    (inputs.sessionLoad / LOAD_REFERENCE) * LOAD_PENALTY_MAX,
  );

  if (loadPenalty > 1) {
    score -= loadPenalty;
    factors.push("recent_session_load");
  }

  if (inputs.hoursSinceLastSession !== null && inputs.hoursSinceLastSession < 24) {
    const recentPenalty = Math.min(
      20,
      RECENT_LOAD_PENALTY_PER_HOUR *
        Math.max(0, 24 - inputs.hoursSinceLastSession),
    );

    score -= recentPenalty;
    factors.push("recent_training");
  } else if (inputs.hoursSinceLastSession === null) {
    missingInputs.push("hoursSinceLastSession");
  }

  if (inputs.soreness !== null) {
    const sorenessPenalty =
      ((inputs.soreness - 1) / 9) * SORENESS_PENALTY_MAX;

    score -= sorenessPenalty;

    if (sorenessPenalty > 1) {
      factors.push("reported_soreness");
    }
  } else {
    missingInputs.push("soreness");
  }

  if (inputs.energy !== null) {
    const energyPenalty = ((10 - inputs.energy) / 9) * ENERGY_PENALTY_MAX;

    score -= energyPenalty;

    if (energyPenalty > 1) {
      factors.push("reported_energy");
    }
  } else {
    missingInputs.push("energy");
  }

  if (inputs.sleepHours !== null) {
    const sleepDeficit = Math.max(0, SLEEP_REFERENCE_HOURS - inputs.sleepHours);
    const sleepPenalty = Math.min(
      SLEEP_PENALTY_MAX,
      (sleepDeficit / SLEEP_REFERENCE_HOURS) * SLEEP_PENALTY_MAX,
    );

    score -= sleepPenalty;

    if (sleepPenalty > 1) {
      factors.push("short_sleep");
    }
  } else {
    missingInputs.push("sleepHours");
  }

  if (inputs.proteinRemainingGrams !== null) {
    if (inputs.proteinRemainingGrams > 30) {
      const proteinPenalty = Math.min(
        PROTEIN_PENALTY_MAX,
        (inputs.proteinRemainingGrams / 60) * PROTEIN_PENALTY_MAX,
      );

      score -= proteinPenalty;
      factors.push("protein_target_missed");
    }
  } else {
    missingInputs.push("proteinRemainingGrams");
  }

  if (inputs.nutritionOnTrack === false) {
    score -= 5;
    factors.push("nutrition_off_track");
  } else if (inputs.nutritionOnTrack === null) {
    missingInputs.push("nutritionOnTrack");
  }

  if (inputs.caloriesRemaining !== null) {
    if (inputs.caloriesRemaining < -200) {
      score -= 5;
      factors.push("calorie_target_missed");
    }
  } else {
    missingInputs.push("caloriesRemaining");
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));

  const totalInputs = 8;
  const confidence = Math.max(
    0.3,
    Math.min(1, (totalInputs - missingInputs.length) / totalInputs),
  );

  return {
    score: clamped,
    category: readinessCategory(clamped),
    factors,
    missingInputs,
    confidence,
  };
}
