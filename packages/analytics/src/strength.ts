/**
 * The strength engine of AIVO.
 *
 * The engine answers one question: **is the user getting stronger, and what
 * should the next week ask for?**
 *
 * AIVO tracks bodyweight movements with a camera. It does not know the weight
 * on the bar, so the classic barbell formulas are carried for the templates
 * that name a load, and the product-facing formulas are defined over the
 * load the product can actually observe: the repetitions, the tempo and the
 * range of motion.
 *
 * Everything here is pure: the same inputs always produce the same
 * prescription. The API gathers the inputs and calls these functions; the
 * clients only render what the API returns.
 */

import { EXERCISE_CATALOGUE } from "@aivo/coach-content";
import type { ProgramSlot } from "@aivo/types";

/**
 * The tempo factor of a repetition.
 *
 * A repetition that is done slowly is harder than one that is done fast, so
 * the same count of repetitions is not the same difficulty. The factor is
 * `3` for a slow tempo (3 seconds down, 1 second pause, 1 second up) and `1`
 * for a normal one.
 */
export const SLOW_TEMPO_FACTOR = 3;

/**
 * The range factor of a repetition.
 *
 * A repetition that covers the whole range of motion is harder than a partial
 * one: the muscle works through more of its length. The factor is `1.5` for a
 * full range and `1` for a partial one.
 */
export const FULL_RANGE_FACTOR = 1.5;

/**
 * The eccentric time of a slow tempo, in milliseconds.
 *
 * The threshold is the time of the descending phase of a 3-1-1 tempo. A
 * repetition that descends slower than that is a slow repetition.
 */
export const SLOW_TEMPO_ECCENTRIC_MS = 2_500;

/**
 * The share of the range of motion a repetition must cover to be full.
 *
 * The tracker records the progress of the movement, from 0 at the start
 * position to 1 at the bottom. A repetition that reached the bottom covered
 * the whole range; a repetition that stopped halfway covered a part of it.
 */
export const FULL_RANGE_PROGRESS = 0.95;

/**
 * The inputs of the difficulty of a set.
 */
export type SetDifficultyInput = {
  /** The number of repetitions that met the completion rule. */
  validReps: number;
  /** The number of sets of the exercise. */
  sets: number;
  /**
   * The eccentric time of the repetition, in milliseconds.
   *
   * `null` when the device did not measure it: the tempo is then unknown,
   * and the difficulty stays the one of a normal tempo.
   */
  eccentricMs?: number | null;
  /**
   * The deepest progress the repetition reached, from 0 to 1.
   *
   * `null` when the device did not measure the range of motion.
   */
  rangeProgress?: number | null;
};

/**
 * The tempo factor of a set.
 *
 * @returns The factor, or `1` when the tempo was not measured.
 */
export function tempoFactor(eccentricMs: number | null | undefined): number {
  if (eccentricMs === null || eccentricMs === undefined) {
    return 1;
  }

  return eccentricMs >= SLOW_TEMPO_ECCENTRIC_MS ? SLOW_TEMPO_FACTOR : 1;
}

/**
 * The range factor of a set.
 *
 * @returns The factor, or `1` when the range was not measured.
 */
export function rangeFactor(rangeProgress: number | null | undefined): number {
  if (rangeProgress === null || rangeProgress === undefined) {
    return 1;
  }

  return rangeProgress >= FULL_RANGE_PROGRESS ? FULL_RANGE_FACTOR : 1;
}

/**
 * The effective repetitions of a set.
 *
 * The effective count is the number of valid repetitions weighted by the
 * tempo and by the range of motion. It is the number the difficulty and the
 * progression are computed on.
 */
export function effectiveReps(input: SetDifficultyInput): number {
  if (input.validReps <= 0) {
    return 0;
  }

  return (
    input.validReps *
    tempoFactor(input.eccentricMs) *
    rangeFactor(input.rangeProgress)
  );
}

/**
 * The difficulty of a set.
 *
 * The difficulty is the effective repetitions multiplied by the number of
 * sets. It is the number the progression moves.
 */
export function setDifficulty(input: SetDifficultyInput): number {
  if (input.sets <= 0) {
    return 0;
  }

  return effectiveReps(input) * input.sets;
}

/**
 * The estimated one repetition maximum, with the Epley formula.
 *
 * The formula is only meaningful for a load the product knows, so it is used
 * by the templates that name a weight. It is never applied to a bodyweight
 * repetition.
 *
 * @returns `null` when the load or the count is missing.
 */
export function estimatedOneRepMax(
  weightKg: number,
  reps: number,
): number | null {
  if (weightKg <= 0 || reps <= 0) {
    return null;
  }

  // The Epley formula is not valid beyond a single repetition: the estimate
  // of a one repetition maximum built on twelve repetitions is a guess.
  if (reps > 12) {
    return null;
  }

  return weightKg * (1 + reps / 30);
}

/**
 * The estimated one repetition maximum, with the Brzycki formula.
 *
 * The formula is kept next to the Epley one so a template can choose the
 * estimate that matches its literature.
 */
export function estimatedOneRepMaxBrzycki(
  weightKg: number,
  reps: number,
): number | null {
  if (weightKg <= 0 || reps <= 0 || reps >= 37) {
    return null;
  }

  return (weightKg * 36) / (37 - reps);
}

/**
 * The share of the one repetition maximum a training max is.
 *
 * The training max is the load the program works at, so the user always has
 * a repetition or two in reserve.
 */
export const TRAINING_MAX_SHARE = 0.9;

/**
 * The training max of a one repetition maximum.
 */
export function trainingMax(oneRepMax: number): number {
  return oneRepMax * TRAINING_MAX_SHARE;
}

/**
 * The working weight of a training max, for a number of repetitions in
 * reserve.
 *
 * The formula of the percentage is the standard one: a repetition in reserve
 * removes about 3.33 % of the training max.
 */
export const RIR_SHARE = 0.0333;

/**
 * The working weight of a training max.
 *
 * @param repsInReserve The repetitions the user kept in reserve, from 0 to 3.
 */
export function workingWeight(
  trainingMaxKg: number,
  repsInReserve: number,
): number {
  const rir = Math.max(0, Math.min(3, repsInReserve));

  return trainingMaxKg * (1 - rir * RIR_SHARE);
}

/**
 * The rate of perceived exertion of a number of repetitions in reserve.
 *
 * `RPE = 10 − RIR`. The engine keeps both, because a user thinks in "I could
 * have done two more" and a coach thinks in "that was an eight out of ten".
 */
export function rateOfPerceivedExertion(repsInReserve: number): number {
  const rir = Math.max(0, Math.min(10, repsInReserve));

  return 10 - rir;
}

/**
 * The repetitions in reserve of a rate of perceived exertion.
 */
export function repsInReserve(rpe: number): number {
  return 10 - Math.max(0, Math.min(10, rpe));
}

/**
 * The outcome of a slot of the last week.
 *
 * The outcome is what the user actually did, and it is compared with the
 * target of the slot to decide what the next week asks for.
 */
export type SlotOutcome = {
  /** The exercise of the slot. */
  exerciseId: ProgramSlot["exerciseId"];
  /** The number of sets the user did. */
  sets: number;
  /** The number of valid repetitions of the slot. */
  validReps: number;
  /**
   * The eccentric time of the repetitions, in milliseconds.
   *
   * `null` when the device did not measure it.
   */
  eccentricMs?: number | null;
  /**
   * The deepest progress the repetitions reached, from 0 to 1.
   *
   * `null` when the device did not measure the range of motion.
   */
  rangeProgress?: number | null;
};

/**
 * The result of the progression of a slot.
 */
export type SlotProgression = {
  /** The exercise of the slot. */
  exerciseId: ProgramSlot["exerciseId"];
  /** The number of sets the next week asks for. */
  sets: number;
  /** The number of repetitions the next week asks for. */
  reps: number | null;
  /** The seconds of a hold the next week asks for. */
  holdSeconds: number | null;
  /** The difficulty the next week aims at. */
  targetDifficulty: number;
  /** What the engine decided. */
  decision: "PROGRESSED" | "HELD" | "REDUCED" | "DELOADED";
  /** The difficulty the user actually reached. */
  achievedDifficulty: number;
};

/**
 * The share of the repetitions that is removed when the user misses the
 * target.
 */
export const PROGRESSION_REDUCTION_SHARE = 0.1;

/**
 * The share of the volume of a deload week.
 */
export const DELOAD_VOLUME_SHARE = 0.6;

/**
 * The number of weeks between two deload weeks.
 *
 * Every fourth week the body needs a lighter week, so the volume drops to
 * 60 % of what it was.
 */
export const DELOAD_PERIOD_WEEKS = 4;

/**
 * Whether a week is a deload week.
 *
 * The first week of a program is week `0`, and the deload weeks are the
 * fourth, the eighth and the twelfth.
 */
export function isDeloadWeek(weekIndex: number): boolean {
  if (weekIndex < 0) {
    return false;
  }

  return weekIndex % DELOAD_PERIOD_WEEKS === DELOAD_PERIOD_WEEKS - 1;
}

/**
 * The number of repetitions the next week asks for.
 *
 * The rule is the progressive overload:
 *
 * - every set reached the target difficulty: one more repetition;
 * - most sets reached it: the repetitions are kept;
 * - most sets missed it: ten percent of the repetitions are removed.
 */
export function nextReps(
  slot: ProgramSlot,
  outcomes: readonly SlotOutcome[],
): { reps: number | null; decision: SlotProgression["decision"] } {
  const relevant = outcomes.filter(
    (outcome) => outcome.exerciseId === slot.exerciseId,
  );

  if (relevant.length === 0 || slot.reps === null) {
    return { reps: slot.reps, decision: "HELD" };
  }

  const reached = relevant.filter(
    (outcome) =>
      setDifficulty({
        validReps: outcome.validReps,
        sets: outcome.sets,
        eccentricMs: outcome.eccentricMs,
        rangeProgress: outcome.rangeProgress,
      }) >= slot.targetDifficulty,
  ).length;

  const share = reached / relevant.length;

  if (share === 1) {
    return { reps: slot.reps + 1, decision: "PROGRESSED" };
  }

  if (share >= 0.5) {
    return { reps: slot.reps, decision: "HELD" };
  }

  return {
    reps: Math.max(1, Math.round(slot.reps * (1 - PROGRESSION_REDUCTION_SHARE))),
    decision: "REDUCED",
  };
}

/**
 * The prescription of the next week.
 *
 * The engine walks the slots of the week and asks for one more repetition
 * when the user earned it, and it keeps the load of the user when they did
 * not.
 *
 * @param slots The slots of the week.
 * @param lastWeek The outcomes of the week before.
 * @param weekIndex The index of the next week, the first week being `0`.
 */
export function nextWeekPrescription(input: {
  slots: ProgramSlot[];
  lastWeek: SlotOutcome[];
  weekIndex: number;
}): SlotProgression[] {
  const deload = isDeloadWeek(input.weekIndex);

  return input.slots.map((slot) => {
    const outcome = input.lastWeek.find(
      (candidate) => candidate.exerciseId === slot.exerciseId,
    );

    const achievedDifficulty =
      outcome === undefined
        ? 0
        : setDifficulty({
            validReps: outcome.validReps,
            sets: outcome.sets,
            eccentricMs: outcome.eccentricMs,
            rangeProgress: outcome.rangeProgress,
          });

    if (deload) {
      const sets = Math.max(1, Math.round(slot.sets * DELOAD_VOLUME_SHARE));

      return {
        exerciseId: slot.exerciseId,
        sets,
        reps: slot.reps,
        holdSeconds: slot.holdSeconds,
        targetDifficulty: slot.targetDifficulty * DELOAD_VOLUME_SHARE,
        decision: "DELOADED" as const,
        achievedDifficulty,
      };
    }

    const next = nextReps(slot, input.lastWeek);

    return {
      exerciseId: slot.exerciseId,
      sets: slot.sets,
      reps: next.reps,
      holdSeconds: slot.holdSeconds,
      targetDifficulty: slot.targetDifficulty,
      decision: next.decision,
      achievedDifficulty,
    };
  });
}

/**
 * The difficulty a slot of the library aims at, for a level of experience.
 *
 * The catalogue knows how hard an exercise is, and the engine uses it as the
 * starting point of a slot the program engine did not build.
 */
export function defaultDifficultyFor(
  exerciseId: ProgramSlot["exerciseId"],
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
): number {
  const metadata = EXERCISE_CATALOGUE[exerciseId];

  if (!metadata) {
    return level === "BEGINNER" ? 0.4 : level === "INTERMEDIATE" ? 0.6 : 0.8;
  }

  const difficulty = metadata.difficulty;

  if (difficulty === "BEGINNER") {
    return 0.4;
  }

  if (difficulty === "INTERMEDIATE") {
    return 0.6;
  }

  return 0.8;
}
