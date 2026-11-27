import type { CopyDescriptor } from "./copy";
import type { CameraView } from "./coach";

/**
 * The shared contracts of the guide of an exercise.
 *
 * The guide of an exercise tells the user where the phone goes and how the
 * movement looks. It is a product asset, not a measurement of the user: the
 * same guide is shown to every user, so it never carries a session.
 *
 * The sentences of the guide are copy descriptors, like every other sentence
 * of the product: the server names the sentence and the numbers it is based
 * on, and the client writes the words in the language of the reader.
 */

/**
 * The picture of the anatomy of an exercise.
 *
 * The bytes live in R2 and the address is public, because the picture is the
 * same for every user. The picture is `null` while the exercise has none:
 * an exercise without a picture is a valid exercise.
 */
export type ExerciseAnatomy = {
  /** The public address of the picture. */
  url: string;
  /** The media type of the picture, such as `image/webp`. */
  mediaType: string;
  /** The width of the picture, when it is known. */
  width: number | null;
  /** The height of the picture, when it is known. */
  height: number | null;
};

/**
 * A muscle group an exercise trains, with the share of the exercise on it.
 *
 * The share is a relative weight, not a physiological measurement. It is
 * calculated by the deterministic engine from the catalogue of the
 * exercises, so the clients never disagree about it.
 */
export type ExerciseMuscleTarget = {
  /** The muscle group, such as `quadriceps`. */
  muscleGroup: string;
  /** The share of the exercise on this muscle, from 0 to 1. */
  share: number;
};

/**
 * One phase of the movement of an exercise.
 *
 * A phase is a step of the movement: the preparation, the descent and the
 * ascent. The title and the body are copy descriptors, so the guide reads in
 * the language of the reader.
 */
export type ExerciseGuidePhase = {
  /** The stable identifier of the phase. */
  id: string;
  /** The title of the phase. */
  title: CopyDescriptor;
  /** The body of the phase. */
  body: CopyDescriptor;
  /**
   * The short tag of the phase.
   *
   * The tag is the one number that matters in the phase: the angle of the
   * hip in the start, the depth in the bottom, the lockout at the top. It is
   * `null` when the phase has no number to show.
   */
  tag: CopyDescriptor | null;
};

/**
 * The summary of the setup of the camera of an exercise.
 *
 * It names the angle the exercise is calibrated with and explains how to
 * place the phone. It never carries a distance the engine cannot back.
 */
export type ExerciseCameraSummary = {
  /** The name of the angle. */
  angle: CopyDescriptor;
  /** The explanation of the setup. */
  body: CopyDescriptor;
};

/**
 * One mistake of the movement of an exercise.
 *
 * A mistake is exactly one rule of the exercise: the rule the coach
 * corrects is the mistake the guide warns about, so the two can never drift
 * apart.
 *
 * The title names the mistake and the body says what it costs, so the
 * reader knows why it matters and not only what it is.
 */
export type ExerciseGuideMistake = {
  /** The stable identifier of the rule of the exercise. */
  id: string;
  /** The name of the mistake. */
  title: CopyDescriptor;
  /** What the mistake costs. */
  body: CopyDescriptor;
};

/**
 * The guide of an exercise, as the clients show it.
 *
 * Every part of it is optional except the exercise itself: an exercise
 * without a picture and without phases still shows its muscle groups and
 * its camera setup.
 */
export type ExerciseGuideContent = {
  /** The exercise the guide belongs to. */
  exerciseId: string;
  /** The picture of the anatomy of the exercise. */
  anatomy: ExerciseAnatomy | null;
  /** The muscle groups the exercise trains, the main one first. */
  targetMuscles: ExerciseMuscleTarget[];
  /** The phases of the movement. */
  phases: ExerciseGuidePhase[];
  /** The mistakes the coach corrects, the main one first. */
  mistakes: ExerciseGuideMistake[];
  /** The summary of the setup of the camera. */
  camera: ExerciseCameraSummary | null;
  /**
   * The angle the camera is calibrated with.
   *
   * It comes from the profile of the exercise, so the badge of the guide
   * never contradicts the session that opens after it.
   */
  cameraAngle: CameraView | null;
};

/** The response of `GET /coach/exercises/:exerciseId/guide`. */
export type ExerciseGuideResponse = {
  guide: ExerciseGuideContent;
};
