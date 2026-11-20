/**
 * The catalogue of the exercises.
 *
 * The catalogue is the one place that says what an exercise is: how hard it
 * is, what it needs, which muscles it trains and how it is named. The
 * tracking thresholds stay in the profiles of `exercises.ts`, because they
 * describe how the camera measures the exercise, not the exercise itself.
 *
 * The catalogue never carries a sentence. The name and the description are
 * keys of the dictionary of AIVO, so the same catalogue is shown in
 * Vietnamese and in English, and a missing sentence is a type error in the
 * clients.
 *
 * The order of the catalogue is the order the clients list the exercises in.
 */

import type { ExerciseId, MovementPattern } from "@aivo/types";

/** How much skill an exercise needs. */
export const EXERCISE_DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export type ExerciseDifficulty = (typeof EXERCISE_DIFFICULTIES)[number];

/**
 * The equipment an exercise may need.
 *
 * The scope is a Vietnamese home: a mat, a wall, a chair, a table and a pair
 * of dumbbells, which two bottles of water can replace.
 */
export const EXERCISE_EQUIPMENT = [
  "MAT",
  "WALL",
  "CHAIR",
  "TABLE",
  "DUMBBELLS",
] as const;
export type ExerciseEquipment = (typeof EXERCISE_EQUIPMENT)[number];

/**
 * The families the recovery and the plan engine group the muscles in.
 *
 * The cardio family is a family of its own: a cardio session tires the
 * quadriceps the way a squat does not, so the recovery of the two is never
 * the same.
 */
export type MuscleFamily = "LOWER_BODY" | "UPPER_BODY" | "CORE" | "CARDIO";

/**
 * The movement patterns the catalogue knows.
 *
 * The pattern is the axis the program engine selects on: two exercises of
 * the same pattern train the same movement, so a day never carries the same
 * pattern twice.
 */
export const MOVEMENT_PATTERNS = [
  "PUSH",
  "PULL",
  "SQUAT",
  "HINGE",
  "BRIDGE",
  "CARRY",
  "ROTATION",
  "CARDIO",
  "CORE",
] as const satisfies readonly MovementPattern[];

/** The muscle groups the coach knows. */
export type MuscleGroup =
  | "quadriceps"
  | "glutes"
  | "hamstrings"
  | "calves"
  | "chest"
  | "triceps"
  | "shoulders"
  | "biceps"
  | "forearms"
  | "upper_back"
  | "lower_back"
  | "core"
  | "cardio";

/**
 * The family of every muscle group.
 *
 * The recovery state is calculated per family, so a session that trains the
 * quadriceps and one that trains the glutes share the lower-body recovery.
 */
export const MUSCLE_GROUP_FAMILY: Record<string, MuscleFamily> = {
  quadriceps: "LOWER_BODY",
  glutes: "LOWER_BODY",
  hamstrings: "LOWER_BODY",
  calves: "LOWER_BODY",
  chest: "UPPER_BODY",
  triceps: "UPPER_BODY",
  shoulders: "UPPER_BODY",
  biceps: "UPPER_BODY",
  forearms: "UPPER_BODY",
  upper_back: "UPPER_BODY",
  lower_back: "CORE",
  core: "CORE",
  cardio: "CARDIO",
} satisfies Record<MuscleGroup, MuscleFamily>;

/** What the catalogue knows about an exercise. */
export type ExerciseMetadata = {
  exerciseId: ExerciseId;
  difficulty: ExerciseDifficulty;
  /** What the user must have. An empty list means bodyweight only. */
  equipment: readonly ExerciseEquipment[];
  /** What makes the exercise more comfortable without being required. */
  optionalEquipment: readonly ExerciseEquipment[];
  /** The families the exercise trains, the family of the main muscle first. */
  families: readonly MuscleFamily[];
  /**
   * The movement pattern the exercise trains.
   *
   * The pattern is the axis the program engine selects on: two exercises of
   * the same pattern train the same movement, so a day never carries the
   * same pattern twice.
   */
  pattern: MovementPattern;
  /**
   * The muscle groups the exercise trains and their contribution.
   *
   * The contributions are relative weights in (0, 1], not physiological
   * measurements. The largest one is the main muscle of the exercise.
   */
  muscles: Partial<Record<MuscleGroup, number>>;
  nameKey: `coach.exercise.${ExerciseId}.name`;
  descriptionKey: `coach.exercise.${ExerciseId}.description`;
};

type MetadataInput = Omit<ExerciseMetadata, "exerciseId" | "nameKey" | "descriptionKey">;

function entry<Id extends ExerciseId>(
  exerciseId: Id,
  input: MetadataInput,
): ExerciseMetadata {
  return {
    exerciseId,
    ...input,
    nameKey: `coach.exercise.${exerciseId}.name`,
    descriptionKey: `coach.exercise.${exerciseId}.description`,
  };
}

/**
 * The metadata of every exercise, in the order the clients list them: the
 * lower body, the upper body, then the core.
 */
export const EXERCISE_CATALOGUE: Record<ExerciseId, ExerciseMetadata> = {
  SQUAT: entry("SQUAT", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: [],
    families: ["LOWER_BODY"],
    pattern: "SQUAT",
    muscles: { quadriceps: 1, glutes: 0.9, hamstrings: 0.5, core: 0.4 },
  }),
  LUNGE: entry("LUNGE", {
    difficulty: "INTERMEDIATE",
    equipment: [],
    optionalEquipment: [],
    families: ["LOWER_BODY"],
    pattern: "SQUAT",
    muscles: { quadriceps: 0.9, glutes: 0.8, hamstrings: 0.7, core: 0.5 },
  }),
  GLUTE_BRIDGE: entry("GLUTE_BRIDGE", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["MAT"],
    families: ["LOWER_BODY", "CORE"],
    pattern: "BRIDGE",
    muscles: { glutes: 1, hamstrings: 0.6, core: 0.3 },
  }),
  HIP_HINGE: entry("HIP_HINGE", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: [],
    families: ["LOWER_BODY", "CORE"],
    pattern: "HINGE",
    muscles: { hamstrings: 1, glutes: 0.8, lower_back: 0.5 },
  }),
  WALL_SIT: entry("WALL_SIT", {
    difficulty: "BEGINNER",
    equipment: ["WALL"],
    optionalEquipment: [],
    families: ["LOWER_BODY"],
    pattern: "SQUAT",
    muscles: { quadriceps: 1, glutes: 0.5 },
  }),
  CALF_RAISE: entry("CALF_RAISE", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["WALL"],
    families: ["LOWER_BODY"],
    pattern: "SQUAT",
    muscles: { calves: 1 },
  }),
  PUSH_UP: entry("PUSH_UP", {
    difficulty: "INTERMEDIATE",
    equipment: [],
    optionalEquipment: [],
    families: ["UPPER_BODY", "CORE"],
    pattern: "PUSH",
    muscles: { chest: 1, triceps: 0.8, shoulders: 0.6, core: 0.5 },
  }),
  KNEE_PUSH_UP: entry("KNEE_PUSH_UP", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["MAT"],
    families: ["UPPER_BODY", "CORE"],
    pattern: "PUSH",
    muscles: { chest: 1, triceps: 0.7, shoulders: 0.5, core: 0.3 },
  }),
  SHOULDER_PRESS: entry("SHOULDER_PRESS", {
    difficulty: "BEGINNER",
    equipment: ["DUMBBELLS"],
    optionalEquipment: [],
    families: ["UPPER_BODY"],
    pattern: "PUSH",
    muscles: { shoulders: 1, triceps: 0.6, core: 0.3 },
  }),
  LATERAL_RAISE: entry("LATERAL_RAISE", {
    difficulty: "BEGINNER",
    equipment: ["DUMBBELLS"],
    optionalEquipment: [],
    families: ["UPPER_BODY"],
    pattern: "PUSH",
    muscles: { shoulders: 1, upper_back: 0.3 },
  }),
  BICEP_CURL: entry("BICEP_CURL", {
    difficulty: "BEGINNER",
    equipment: ["DUMBBELLS"],
    optionalEquipment: [],
    families: ["UPPER_BODY"],
    pattern: "PULL",
    muscles: { biceps: 1, forearms: 0.4 },
  }),
  PLANK: entry("PLANK", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["MAT"],
    families: ["CORE"],
    pattern: "CORE",
    muscles: { core: 1, shoulders: 0.4 },
  }),
  SIT_UP: entry("SIT_UP", {
    difficulty: "INTERMEDIATE",
    equipment: [],
    optionalEquipment: ["MAT"],
    families: ["CORE"],
    pattern: "CORE",
    muscles: { core: 1 },
  }),
  SUPERMAN: entry("SUPERMAN", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["MAT"],
    families: ["CORE", "UPPER_BODY"],
    pattern: "CORE",
    muscles: { lower_back: 1, upper_back: 0.6, glutes: 0.4 },
  }),
  TRICEP_DIP: entry("TRICEP_DIP", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["CHAIR"],
    families: ["UPPER_BODY"],
    pattern: "PUSH",
    muscles: { triceps: 1, shoulders: 0.5, chest: 0.4 },
  }),
  INVERTED_ROW: entry("INVERTED_ROW", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["TABLE"],
    families: ["UPPER_BODY"],
    pattern: "PULL",
    muscles: { upper_back: 1, biceps: 0.6, forearms: 0.4 },
  }),
  SINGLE_LEG_GLUTE_BRIDGE: entry("SINGLE_LEG_GLUTE_BRIDGE", {
    difficulty: "INTERMEDIATE",
    equipment: [],
    optionalEquipment: ["MAT"],
    families: ["LOWER_BODY", "CORE"],
    pattern: "BRIDGE",
    muscles: { glutes: 1, hamstrings: 0.6, core: 0.4 },
  }),
  FARMER_CARRY: entry("FARMER_CARRY", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["DUMBBELLS"],
    families: ["UPPER_BODY", "LOWER_BODY"],
    pattern: "CARRY",
    muscles: { forearms: 1, core: 0.7, shoulders: 0.5, glutes: 0.4 },
  }),
  TORSO_TWIST: entry("TORSO_TWIST", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: [],
    families: ["CORE"],
    pattern: "ROTATION",
    muscles: { core: 1, lower_back: 0.4 },
  }),
  JUMPING_JACK: entry("JUMPING_JACK", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: [],
    families: ["CARDIO"],
    pattern: "CARDIO",
    muscles: { cardio: 1, shoulders: 0.5, calves: 0.4 },
  }),
  HIGH_KNEES: entry("HIGH_KNEES", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: [],
    families: ["CARDIO"],
    pattern: "CARDIO",
    muscles: { cardio: 1, quadriceps: 0.6, calves: 0.5 },
  }),
  PLANK_SHOULDER_TAP: entry("PLANK_SHOULDER_TAP", {
    difficulty: "BEGINNER",
    equipment: [],
    optionalEquipment: ["MAT"],
    families: ["CORE"],
    pattern: "CORE",
    muscles: { core: 1, shoulders: 0.6, upper_back: 0.4 },
  }),
};

/** The metadata of an exercise. */
export function exerciseMetadataOf(exerciseId: ExerciseId): ExerciseMetadata {
  return EXERCISE_CATALOGUE[exerciseId];
}

/** Whether an exercise can be done without any equipment. */
export function isBodyweightOnly(exerciseId: ExerciseId): boolean {
  return EXERCISE_CATALOGUE[exerciseId].equipment.length === 0;
}

/** The exercises that train a family, in the order of the catalogue. */
export function exercisesOfFamily(family: MuscleFamily): ExerciseId[] {
  return (Object.keys(EXERCISE_CATALOGUE) as ExerciseId[]).filter((id) =>
    EXERCISE_CATALOGUE[id].families.includes(family),
  );
}
