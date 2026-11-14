/**
 * The camera of the coach.
 *
 * An exercise is calibrated for an angle, and an angle is read by a camera.
 * The mapping between the two is pure data, so it lives here instead of in a
 * screen: the mobile app opens the right camera, the hint of the screen
 * matches the camera that is open and the server never has to guess.
 *
 * The front camera mirrors the preview, so the body of the user looks like a
 * mirror. The rules of the coach measure angles and distances, and a mirror
 * does not change an angle: the same repetition is counted the same way from
 * either camera.
 */

import type { CameraView, ExerciseId } from "@aivo/types";

import { EXERCISE_PROFILES } from "./exercises";

/**
 * The camera that looks at the user.
 *
 * `front` is the selfie camera, `back` is the camera of the back of the
 * phone.
 */
export type CoachCameraFacing = "front" | "back";

/**
 * The warning the screen shows when the camera is not the recommended one.
 *
 * The ids are stable, so the copy of the warnings lives in the dictionary of
 * the app and never in the domain.
 */
export const CAMERA_FACING_WARNING = {
  /** The exercise is measured from the side and the front camera is open. */
  sideViewExpected: "cameraSideViewExpected",
  /** The exercise is measured from the front and the back camera is open. */
  frontViewExpected: "cameraFrontViewExpected",
} as const;

/**
 * The ids of the warnings of the camera.
 *
 * The union is closed, so the app can map every id onto a key of its
 * dictionary without a cast.
 */
export type CameraFacingWarningId =
  (typeof CAMERA_FACING_WARNING)[keyof typeof CAMERA_FACING_WARNING];

/**
 * The camera that reads a view.
 *
 * A front view and a front diagonal view are read by the selfie camera: the
 * user turns the phone towards themselves. A side view is read by the back
 * camera, which is the one that can stand on a table and look at the user
 * from the side.
 */
export function cameraFacingOfView(view: CameraView): CoachCameraFacing {
  return view === "FRONT" || view === "FRONT_DIAGONAL" ? "front" : "back";
}

/**
 * The camera that should look at an exercise.
 *
 * The angle an exercise was calibrated with decides the camera: the exercises
 * of the front open the selfie camera and the exercises of the side open the
 * back camera.
 */
export function cameraFacingOfExercise(
  exerciseId: ExerciseId,
): CoachCameraFacing {
  return cameraFacingOfView(
    EXERCISE_PROFILES[exerciseId].preferredCameraView,
  );
}

/**
 * Whether the front camera is the recommended one for an exercise.
 */
export function isFrontCameraRecommended(
  exerciseId: ExerciseId,
): boolean {
  return cameraFacingOfExercise(exerciseId) === "front";
}

/**
 * The warning of a camera that does not match the exercise.
 *
 * The user may always use the camera they want, but the thresholds of the
 * rules were calibrated for one angle. The screen is told about the
 * mismatch, so the coach never corrects the user about something the camera
 * angle made up.
 *
 * @returns The id of the warning, or `null` when the camera is the
 * recommended one.
 */
export function cameraFacingWarning(
  exerciseId: ExerciseId,
  facing: CoachCameraFacing,
): CameraFacingWarningId | null {
  const recommended = cameraFacingOfExercise(exerciseId);

  if (recommended === facing) {
    return null;
  }

  return recommended === "front"
    ? CAMERA_FACING_WARNING.frontViewExpected
    : CAMERA_FACING_WARNING.sideViewExpected;
}
