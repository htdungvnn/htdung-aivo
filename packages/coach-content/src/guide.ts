/**
 * The guide of the exercises.
 *
 * The guide tells the user how to set the camera up and how the movement
 * looks. It is data, not code: the screen renders it and a test can read it
 * without rendering anything.
 *
 * The guide never carries a sentence. It carries stable ids, and the words
 * live in the dictionary of AIVO, so the same guide is shown in Vietnamese
 * and in English. The rule ids of the form rules are reused as the ids of
 * the mistakes, so a mistake the coach speaks and a mistake the guide shows
 * can never drift apart.
 */

import type { ExerciseId } from "@aivo/types";

import { cameraFacingOfExercise, type CoachCameraFacing } from "./camera";
import { EXERCISE_PROFILES } from "./exercises";

/**
 * A step of the setup of the camera.
 *
 * The steps are shared by every exercise: the camera of a phone is the same
 * camera, whatever the movement it watches.
 */
export type CameraSetupStepId =
  | "distance"
  | "light"
  | "framing"
  | "steady";

/**
 * The steps of the setup of the camera, in the order they are done.
 *
 * The order matters: the distance comes first, because the framing of the
 * body cannot be judged before the distance is known, and the stability comes
 * last, because a stable surface is what the whole setup stands on.
 */
export const CAMERA_SETUP_STEPS: readonly CameraSetupStepId[] = [
  "distance",
  "light",
  "framing",
  "steady",
];

/**
 * The guide of an exercise.
 */
export type ExerciseGuide = {
  /** The exercise the guide belongs to. */
  exerciseId: ExerciseId;
  /** The camera that should look at the exercise. */
  cameraFacing: CoachCameraFacing;
  /** The id of the sentence of the start position. */
  startCueId: string;
  /** The id of the sentence of the bottom position. */
  bottomCueId: string;
  /**
   * The ids of the sentences of the mistakes.
   *
   * The ids are the ids of the form rules of the profile, so the guide shows
   * exactly the mistakes the coach corrects.
   */
  mistakeCueIds: readonly string[];
};

/**
 * The guide of every exercise.
 *
 * The guide is built from the profile of the exercise, so a rule added to the
 * profile shows up in the guide without anyone touching the guide.
 */
export const EXERCISE_GUIDES: Record<ExerciseId, ExerciseGuide> = {
  SQUAT: guideOfProfile("SQUAT"),
  PUSH_UP: guideOfProfile("PUSH_UP"),
  BICEP_CURL: guideOfProfile("BICEP_CURL"),
  LUNGE: guideOfProfile("LUNGE"),
  SHOULDER_PRESS: guideOfProfile("SHOULDER_PRESS"),
  PLANK: guideOfProfile("PLANK"),
  GLUTE_BRIDGE: guideOfProfile("GLUTE_BRIDGE"),
  HIP_HINGE: guideOfProfile("HIP_HINGE"),
  CALF_RAISE: guideOfProfile("CALF_RAISE"),
  WALL_SIT: guideOfProfile("WALL_SIT"),
  SIT_UP: guideOfProfile("SIT_UP"),
  SUPERMAN: guideOfProfile("SUPERMAN"),
  KNEE_PUSH_UP: guideOfProfile("KNEE_PUSH_UP"),
  LATERAL_RAISE: guideOfProfile("LATERAL_RAISE"),
  TRICEP_DIP: guideOfProfile("TRICEP_DIP"),
  INVERTED_ROW: guideOfProfile("INVERTED_ROW"),
  SINGLE_LEG_GLUTE_BRIDGE: guideOfProfile("SINGLE_LEG_GLUTE_BRIDGE"),
  FARMER_CARRY: guideOfProfile("FARMER_CARRY"),
  TORSO_TWIST: guideOfProfile("TORSO_TWIST"),
  JUMPING_JACK: guideOfProfile("JUMPING_JACK"),
  HIGH_KNEES: guideOfProfile("HIGH_KNEES"),
  PLANK_SHOULDER_TAP: guideOfProfile("PLANK_SHOULDER_TAP"),
};

/**
 * Build the guide of an exercise from its profile.
 */
function guideOfProfile(exerciseId: ExerciseId): ExerciseGuide {
  const profile = EXERCISE_PROFILES[exerciseId];

  return {
    exerciseId,
    cameraFacing: cameraFacingOfExercise(exerciseId),
    startCueId: `${exerciseId}.start`,
    bottomCueId: `${exerciseId}.bottom`,
    mistakeCueIds: profile.formRules.map((rule) => rule.id),
  };
}

/**
 * The guide of an exercise.
 *
 * @returns The guide of the exercise, or `null` when the exercise is not
 * tracked by the coach.
 */
export function guideOf(exerciseId: ExerciseId): ExerciseGuide | null {
  return EXERCISE_GUIDES[exerciseId] ?? null;
}
