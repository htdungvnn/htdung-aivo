import type { TranslationKey } from "@aivo/i18n";
import type { ExerciseGuide } from "@aivo/coach-content";
import type { CameraView } from "@aivo/types";

/**
 * The view model of the guide of an exercise.
 *
 * The guide carries stable ids and the dictionary carries the sentences. The
 * view model joins the two in one place, so a screen never builds a key of
 * the dictionary on its own.
 */

/**
 * The key of the sentence of the camera of an exercise.
 */
export function cameraCueKey(guide: ExerciseGuide): TranslationKey {
  return guide.cameraFacing === "front"
    ? "coach.guide.camera.front"
    : "coach.guide.camera.side";
}

/**
 * The key of the sentence of a step of the setup of the camera.
 */
export function cameraStepCueKey(step: string): TranslationKey {
  return `coach.guide.camera.step.${step}` as TranslationKey;
}

/**
 * The key of the sentence of the start position of an exercise.
 */
export function startCueKey(guide: ExerciseGuide): TranslationKey {
  return `coach.guide.${guide.startCueId}` as TranslationKey;
}

/**
 * The key of the sentence of the bottom position of an exercise.
 */
export function bottomCueKey(guide: ExerciseGuide): TranslationKey {
  return `coach.guide.${guide.bottomCueId}` as TranslationKey;
}

/**
 * The key of the sentence of a mistake of an exercise.
 */
export function mistakeCueKey(mistakeId: string): TranslationKey {
  return `coach.guide.${mistakeId}` as TranslationKey;
}

/**
 * The key of the sentence of a muscle group.
 *
 * The muscle group comes from the catalogue of the exercises, so the key is
 * built from a known set of names.
 */
export function muscleCueKey(muscleGroup: string): TranslationKey {
  return `coach.muscle.${muscleGroup}` as TranslationKey;
}

/**
 * The key of the latin name of a muscle group.
 */
export function muscleLatinCueKey(muscleGroup: string): TranslationKey {
  return `coach.muscle.${muscleGroup}.latin` as TranslationKey;
}

/**
 * The key of the sentence of the angle of the camera.
 *
 * The angle comes from the profile of the exercise, so the badge of the
 * header never contradicts the session that opens after it.
 */
export function cameraViewKey(view: CameraView): TranslationKey {
  switch (view) {
    case "FRONT":
      return "stitch.coach.guide.view.front";
    case "FRONT_DIAGONAL":
      return "stitch.coach.guide.view.frontDiagonal";
    case "LEFT_SIDE":
      return "stitch.coach.guide.view.leftSide";
    case "RIGHT_SIDE":
      return "stitch.coach.guide.view.rightSide";
  }
}
