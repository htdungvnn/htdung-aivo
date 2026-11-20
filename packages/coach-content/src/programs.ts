/**
 * The program templates of AIVO.
 *
 * A template is the shape of a week: how many days it has, what each day
 * trains and in which order. The templates live in the package so that the
 * seed migration can be generated from them, and the API reads the rows of
 * D1 so that the product can edit a template without a release.
 *
 * The templates are the **baseline** of the program engine: the engine
 * selects one and adapts it to the equipment, the duration and the recovery
 * of the user.
 */

import type { ProgramDay, ProgramSlot, ProgramTemplate } from "@aivo/types";

import { EXERCISE_CATALOGUE } from "./catalogue";

/**
 * The version of the templates of the package.
 *
 * The API refuses a row of D1 whose version is older than this one, so a
 * template can never drift silently.
 */
export const PROGRAM_TEMPLATE_VERSION = "2026-11-20";

/**
 * The difficulty a slot of a beginner aims at.
 *
 * The difficulty is the *effective* difficulty of a set: the repetitions,
 * the tempo and the range of motion together. It is a number between zero
 * and one, and it is the number the progression engine moves.
 */
const BEGINNER_DIFFICULTY = 0.4;

/**
 * The difficulty a slot of an intermediate aims at.
 */
const INTERMEDIATE_DIFFICULTY = 0.6;

/**
 * The difficulty a slot of an advanced aims at.
 */
const ADVANCED_DIFFICULTY = 0.8;

/**
 * Build a slot of a program.
 *
 * The pattern is read from the catalogue, so a slot can never claim a
 * pattern the exercise does not train.
 */
function slot(
  exerciseId: ProgramSlot["exerciseId"],
  sets: number,
  reps: number | null,
  holdSeconds: number | null,
  targetDifficulty: number,
): ProgramSlot {
  return {
    pattern: EXERCISE_CATALOGUE[exerciseId].pattern,
    exerciseId,
    sets,
    reps,
    holdSeconds,
    targetDifficulty,
  };
}

/**
 * Build a day of a program.
 */
function day(label: string, slots: ProgramSlot[]): ProgramDay {
  return { label, slots };
}

/**
 * The templates of the program library.
 *
 * The five templates cover the five shapes a week can have: a beginner who
 * trains the whole body, a mixed split of four days, the six days of the
 * muscle split, the conditioning of the cardio and the mobility of the
 * habits.
 *
 * **The rule of a day.** A day never trains the same main muscle twice, and
 * never carries the same exercise twice. A day that trains the chest three
 * times is a day the body cannot recover from.
 *
 * **Every exercise of the catalogue is prescribed somewhere.** The eight
 * exercises of the second phase fill the patterns the library did not have
 * — `CARRY`, `ROTATION` and `CARDIO` — and the strength patterns they
 * complete reach the split templates. An exercise that no template names is
 * an exercise the camera can measure and the plan never asks for, so the
 * test of the library proves that every one of them is prescribed.
 */
export const PROGRAM_TEMPLATES: ProgramTemplate[] = [
  {
    id: "template-full-body",
    focus: "FULL_BODY",
    daysPerWeek: 3,
    version: PROGRAM_TEMPLATE_VERSION,
    days: [
      day("Full body A", [
        slot("SQUAT", 3, 12, null, BEGINNER_DIFFICULTY),
        slot("PUSH_UP", 3, 10, null, BEGINNER_DIFFICULTY),
        slot("TRICEP_DIP", 3, 10, null, BEGINNER_DIFFICULTY),
        slot("HIP_HINGE", 3, 12, null, BEGINNER_DIFFICULTY),
        slot("PLANK", 3, null, 30, BEGINNER_DIFFICULTY),
      ]),
      day("Full body B", [
        slot("LUNGE", 3, 10, null, BEGINNER_DIFFICULTY),
        slot("BICEP_CURL", 3, 12, null, BEGINNER_DIFFICULTY),
        slot("FARMER_CARRY", 3, null, 40, BEGINNER_DIFFICULTY),
        slot("GLUTE_BRIDGE", 3, 15, null, BEGINNER_DIFFICULTY),
        slot("SUPERMAN", 3, 12, null, BEGINNER_DIFFICULTY),
      ]),
      day("Full body C", [
        slot("WALL_SIT", 3, null, 40, BEGINNER_DIFFICULTY),
        slot("SINGLE_LEG_GLUTE_BRIDGE", 3, 12, null, BEGINNER_DIFFICULTY),
        slot("KNEE_PUSH_UP", 3, 10, null, BEGINNER_DIFFICULTY),
        slot("CALF_RAISE", 3, 15, null, BEGINNER_DIFFICULTY),
        slot("SIT_UP", 3, 12, null, BEGINNER_DIFFICULTY),
      ]),
    ],
  },
  {
    id: "template-upper-lower",
    focus: "UPPER_LOWER",
    daysPerWeek: 4,
    version: PROGRAM_TEMPLATE_VERSION,
    days: [
      day("Upper A", [
        slot("PUSH_UP", 4, 10, null, INTERMEDIATE_DIFFICULTY),
        slot("TRICEP_DIP", 3, 10, null, INTERMEDIATE_DIFFICULTY),
        slot("BICEP_CURL", 3, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("SHOULDER_PRESS", 3, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("PLANK", 3, null, 45, INTERMEDIATE_DIFFICULTY),
      ]),
      day("Lower A", [
        slot("SQUAT", 4, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("HIP_HINGE", 3, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("SINGLE_LEG_GLUTE_BRIDGE", 3, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("SUPERMAN", 3, 12, null, INTERMEDIATE_DIFFICULTY),
      ]),
      day("Upper B", [
        slot("KNEE_PUSH_UP", 4, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("LATERAL_RAISE", 3, 14, null, INTERMEDIATE_DIFFICULTY),
        slot("INVERTED_ROW", 3, 10, null, INTERMEDIATE_DIFFICULTY),
        slot("BICEP_CURL", 3, 14, null, INTERMEDIATE_DIFFICULTY),
        slot("SIT_UP", 3, 15, null, INTERMEDIATE_DIFFICULTY),
      ]),
      day("Lower B", [
        slot("LUNGE", 4, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("CALF_RAISE", 3, 15, null, INTERMEDIATE_DIFFICULTY),
        slot("GLUTE_BRIDGE", 3, 15, null, INTERMEDIATE_DIFFICULTY),
        slot("FARMER_CARRY", 3, null, 40, INTERMEDIATE_DIFFICULTY),
        slot("PLANK", 3, null, 45, INTERMEDIATE_DIFFICULTY),
      ]),
    ],
  },
  {
    id: "template-ppl",
    focus: "PPL",
    daysPerWeek: 6,
    version: PROGRAM_TEMPLATE_VERSION,
    days: [
      day("Push A", [
        slot("PUSH_UP", 4, 12, null, ADVANCED_DIFFICULTY),
        slot("SHOULDER_PRESS", 4, 10, null, ADVANCED_DIFFICULTY),
        slot("TRICEP_DIP", 3, 10, null, ADVANCED_DIFFICULTY),
        slot("BICEP_CURL", 3, 15, null, ADVANCED_DIFFICULTY),
        slot("PLANK", 3, null, 60, ADVANCED_DIFFICULTY),
      ]),
      day("Pull A", [
        slot("BICEP_CURL", 4, 12, null, ADVANCED_DIFFICULTY),
        slot("INVERTED_ROW", 4, 10, null, ADVANCED_DIFFICULTY),
        slot("FARMER_CARRY", 3, null, 40, ADVANCED_DIFFICULTY),
        slot("SUPERMAN", 4, 15, null, ADVANCED_DIFFICULTY),
        slot("PLANK", 3, null, 60, ADVANCED_DIFFICULTY),
      ]),
      day("Legs A", [
        slot("SQUAT", 4, 12, null, ADVANCED_DIFFICULTY),
        slot("SINGLE_LEG_GLUTE_BRIDGE", 3, 12, null, ADVANCED_DIFFICULTY),
        slot("HIP_HINGE", 4, 12, null, ADVANCED_DIFFICULTY),
        slot("CALF_RAISE", 3, 15, null, ADVANCED_DIFFICULTY),
        slot("PLANK", 3, null, 60, ADVANCED_DIFFICULTY),
      ]),
      day("Push B", [
        slot("KNEE_PUSH_UP", 4, 15, null, ADVANCED_DIFFICULTY),
        slot("LATERAL_RAISE", 3, 15, null, ADVANCED_DIFFICULTY),
        slot("TRICEP_DIP", 3, 10, null, ADVANCED_DIFFICULTY),
        slot("SIT_UP", 3, 18, null, ADVANCED_DIFFICULTY),
      ]),
      day("Pull B", [
        slot("BICEP_CURL", 4, 15, null, ADVANCED_DIFFICULTY),
        slot("INVERTED_ROW", 4, 10, null, ADVANCED_DIFFICULTY),
        slot("SUPERMAN", 4, 15, null, ADVANCED_DIFFICULTY),
        slot("SIT_UP", 3, 20, null, ADVANCED_DIFFICULTY),
      ]),
      day("Legs B", [
        slot("LUNGE", 4, 12, null, ADVANCED_DIFFICULTY),
        slot("GLUTE_BRIDGE", 4, 18, null, ADVANCED_DIFFICULTY),
        slot("CALF_RAISE", 4, 15, null, ADVANCED_DIFFICULTY),
        slot("PLANK", 3, null, 60, ADVANCED_DIFFICULTY),
      ]),
    ],
  },
  {
    id: "template-conditioning",
    focus: "CONDITIONING",
    daysPerWeek: 3,
    version: PROGRAM_TEMPLATE_VERSION,
    days: [
      day("Conditioning A", [
        slot("SQUAT", 3, 20, null, INTERMEDIATE_DIFFICULTY),
        slot("PUSH_UP", 3, 15, null, INTERMEDIATE_DIFFICULTY),
        slot("JUMPING_JACK", 3, 20, null, INTERMEDIATE_DIFFICULTY),
        slot("PLANK", 3, null, 45, INTERMEDIATE_DIFFICULTY),
      ]),
      day("Conditioning B", [
        slot("LUNGE", 3, 16, null, INTERMEDIATE_DIFFICULTY),
        slot("BICEP_CURL", 3, 20, null, INTERMEDIATE_DIFFICULTY),
        slot("HIGH_KNEES", 3, 20, null, INTERMEDIATE_DIFFICULTY),
        slot("SIT_UP", 3, 15, null, INTERMEDIATE_DIFFICULTY),
      ]),
      day("Conditioning C", [
        slot("CALF_RAISE", 3, 20, null, INTERMEDIATE_DIFFICULTY),
        slot("KNEE_PUSH_UP", 3, 15, null, INTERMEDIATE_DIFFICULTY),
        slot("TORSO_TWIST", 3, 12, null, INTERMEDIATE_DIFFICULTY),
        slot("SUPERMAN", 3, 15, null, INTERMEDIATE_DIFFICULTY),
      ]),
    ],
  },
  {
    id: "template-mobility",
    focus: "MOBILITY",
    daysPerWeek: 2,
    version: PROGRAM_TEMPLATE_VERSION,
    days: [
      day("Mobility A", [
        slot("HIP_HINGE", 3, 12, null, BEGINNER_DIFFICULTY),
        slot("GLUTE_BRIDGE", 3, 15, null, BEGINNER_DIFFICULTY),
        slot("PLANK_SHOULDER_TAP", 3, 12, null, BEGINNER_DIFFICULTY),
      ]),
      day("Mobility B", [
        slot("WALL_SIT", 2, null, 40, BEGINNER_DIFFICULTY),
        slot("LATERAL_RAISE", 3, 14, null, BEGINNER_DIFFICULTY),
        slot("TORSO_TWIST", 3, 12, null, BEGINNER_DIFFICULTY),
        slot("SUPERMAN", 3, 12, null, BEGINNER_DIFFICULTY),
      ]),
    ],
  },
];
