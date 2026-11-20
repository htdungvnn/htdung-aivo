/**
 * Shared contracts of the programs of AIVO.
 *
 * A program is the shape of a week: how many days it has, what each day
 * trains and in which order. The template is data, not code: the product
 * edits it in D1 without a release, and the version of the row is the
 * version of the data.
 */

import type { ExerciseId } from "./coach";

/**
 * The movement pattern an exercise trains.
 *
 * The pattern is the axis the program engine selects on: two exercises of
 * the same pattern train the same movement, so a day never carries the same
 * pattern twice.
 */
export type MovementPattern =
  | "PUSH"
  | "PULL"
  | "SQUAT"
  | "HINGE"
  | "BRIDGE"
  | "CARRY"
  | "ROTATION"
  | "CARDIO"
  | "CORE";

/**
 * The focus of a program.
 *
 * The focus is what the template optimizes for. The engine picks the
 * template whose focus matches the goal of the user.
 */
export type ProgramFocus =
  | "FULL_BODY"
  | "UPPER_LOWER"
  | "PPL"
  | "CONDITIONING"
  | "MOBILITY";

/**
 * One slot of a day of a program.
 *
 * A slot is one exercise with the dose it is prescribed at: the sets, the
 * repetitions or the hold, and the difficulty the slot aims at.
 */
export type ProgramSlot = {
  /** The movement pattern the slot trains. */
  pattern: MovementPattern;
  /** The exercise the slot prescribes. */
  exerciseId: ExerciseId;
  /** The number of sets of the slot. */
  sets: number;
  /** The repetitions of a set, or `null` for a hold. */
  reps: number | null;
  /** The seconds of a hold, or `null` for a set of repetitions. */
  holdSeconds: number | null;
  /** The effective difficulty the slot aims at. */
  targetDifficulty: number;
};

/**
 * One day of a program.
 */
export type ProgramDay = {
  /** The label of the day, in the language of the client. */
  label: string;
  /** The slots of the day, in the order they are performed. */
  slots: ProgramSlot[];
};

/**
 * A template of a program.
 *
 * The template carries the version of the data: the API refuses a template
 * whose version is older than the version of the code, so a template can
 * never drift silently.
 */
export type ProgramTemplate = {
  /** The identifier of the template. */
  id: string;
  /** The focus of the template. */
  focus: ProgramFocus;
  /** The number of days of the week the template trains. */
  daysPerWeek: number;
  /** The days of the week, in the order they are performed. */
  days: ProgramDay[];
  /** The version of the template. */
  version: string;
};
