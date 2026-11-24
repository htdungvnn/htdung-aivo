/**
 * The setup of the camera of an exercise.
 *
 * The setup is data, not code: it says where the phone goes and which
 * angles the coach can read. It lives here so the Web app and the Mobile app
 * answer the same question with the same answer, and so a screen never
 * invents an angle the engine does not read.
 *
 * The distances and the heights of a mockup are not part of the data: AIVO
 * has no calibrated value for them, so the guide names the steps of the setup
 * instead of a number the engine cannot back.
 */

import type { CameraView, ExerciseId } from "@aivo/types";

import { cameraFacingOfExercise, type CoachCameraFacing } from "./camera";
import { EXERCISE_PROFILES } from "./exercises";
import { CAMERA_SETUP_STEPS, type CameraSetupStepId } from "./guide";

/**
 * The angles a camera can read.
 *
 * The order is the order of the guide: from the front to the sides.
 */
export const CAMERA_VIEWS = [
  "FRONT",
  "FRONT_DIAGONAL",
  "LEFT_SIDE",
  "RIGHT_SIDE",
] as const satisfies readonly CameraView[];

/**
 * The setup of the camera of one exercise.
 */
export type CameraSetup = {
  /** The exercise the setup belongs to. */
  exerciseId: ExerciseId;
  /** The camera that should look at the exercise. */
  cameraFacing: CoachCameraFacing;
  /** The angle the exercise is calibrated with. */
  preferredCameraView: CameraView;
  /** The angles the exercise can also be tracked from. */
  supportedCameraViews: readonly CameraView[];
  /** The steps of the setup, in the order they are done. */
  steps: readonly CameraSetupStepId[];
};

/**
 * The setup of the camera of every exercise.
 *
 * The setup is read from the profile of the exercise, so a rule added to the
 * profile shows up in the guide without anyone touching the guide.
 */
export function cameraSetupOf(exerciseId: ExerciseId): CameraSetup | null {
  const profile = EXERCISE_PROFILES[exerciseId];

  if (!profile) {
    return null;
  }

  return {
    exerciseId,
    cameraFacing: cameraFacingOfExercise(exerciseId),
    preferredCameraView: profile.preferredCameraView,
    supportedCameraViews: profile.supportedCameraViews,
    steps: CAMERA_SETUP_STEPS,
  };
}
