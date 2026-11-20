/**
 * The live detector of the coach.
 *
 * The screen shows the body of the user with the joints the coach measures
 * drawn over it. The joints are the eyes of the user: a knee that drifts
 * turns red before the coach has to say anything.
 *
 * The overlay never re-implements the tracking. The rules live in
 * `@aivo/coach-content` and the landmarks come from the detector, so the
 * picture on the screen and the correction the coach speaks can never
 * disagree.
 */

import type { JointStyle, LandmarkName, SkeletonOptions } from "expo-mediapipe-pose";

import type { ExerciseId } from "@aivo/types";

/**
 * The joints a rule reads.
 *
 * When a rule is broken, the joints it reads turn red: the user sees where
 * the problem is before the coach finishes the sentence.
 */
const RULE_JOINTS: Record<string, readonly LandmarkName[]> = {
  squat_excessive_lean: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  squat_heel_lift: ["leftAnkle", "rightAnkle", "leftHeel", "rightHeel"],
  squat_knee_alignment: ["leftKnee", "rightKnee"],
  squat_incomplete_lockout: ["leftKnee", "rightKnee"],
  push_up_sagging_hip: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  bicep_curl_swinging: ["leftElbow", "rightElbow", "leftWrist", "rightWrist"],
  lunge_knee_alignment: ["leftKnee", "rightKnee"],
  shoulder_press_asymmetry: [
    "leftShoulder",
    "rightShoulder",
    "leftElbow",
    "rightElbow",
  ],
  plank_hip_sagging: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  glute_bridge_uneven_hips: ["leftHip", "rightHip"],
  hip_hinge_squatting: ["leftKnee", "rightKnee"],
  calf_raise_uneven: ["leftHeel", "rightHeel"],
  calf_raise_bent_knees: ["leftKnee", "rightKnee"],
  wall_sit_too_high: ["leftKnee", "rightKnee"],
  wall_sit_leaning_forward: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  sit_up_straight_legs: ["leftKnee", "rightKnee"],
  superman_too_high: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  knee_push_up_hip_bend: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  lateral_raise_too_high: ["leftElbow", "rightElbow"],
  lateral_raise_asymmetry: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow"],
  tricep_dip_leaning_forward: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  inverted_row_asymmetry: ["leftElbow", "rightElbow", "leftWrist", "rightWrist"],
  single_leg_glute_bridge_uneven_hips: ["leftHip", "rightHip"],
  farmer_carry_leaning: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  torso_twist_asymmetry: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  jumping_jack_asymmetry: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow"],
  high_knees_leaning_back: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  plank_shoulder_tap_hip_sagging: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
};

/**
 * The joints an exercise measures.
 *
 * These joints are always drawn a little larger: the user needs to know what
 * the coach is looking at, even when everything is going well.
 */
const EXERCISE_JOINTS: Record<ExerciseId, readonly LandmarkName[]> = {
  SQUAT: ["leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"],
  LUNGE: ["leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"],
  PUSH_UP: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  BICEP_CURL: ["leftElbow", "rightElbow", "leftWrist", "rightWrist"],
  SHOULDER_PRESS: [
    "leftShoulder",
    "rightShoulder",
    "leftElbow",
    "rightElbow",
    "leftWrist",
    "rightWrist",
  ],
  PLANK: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  GLUTE_BRIDGE: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee"],
  HIP_HINGE: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee"],
  CALF_RAISE: ["leftAnkle", "rightAnkle", "leftHeel", "rightHeel"],
  WALL_SIT: ["leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"],
  SIT_UP: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee"],
  SUPERMAN: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  KNEE_PUSH_UP: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftHip", "rightHip"],
  LATERAL_RAISE: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist"],
  TRICEP_DIP: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist"],
  INVERTED_ROW: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist"],
  SINGLE_LEG_GLUTE_BRIDGE: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftKnee", "rightKnee"],
  FARMER_CARRY: ["leftShoulder", "rightShoulder", "leftHip", "rightHip", "leftWrist", "rightWrist"],
  TORSO_TWIST: ["leftShoulder", "rightShoulder", "leftHip", "rightHip"],
  JUMPING_JACK: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist"],
  HIGH_KNEES: ["leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"],
  PLANK_SHOULDER_TAP: ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist"],
};

/**
 * The appearance of the overlay.
 */
export type DetectorOverlayTheme = {
  /** The color of a body that moves well. */
  readonly good: string;
  /** The color of the joints the coach is looking at. */
  readonly focus: string;
  /** The color of a joint that breaks a rule. */
  readonly warning: string;
  /** The width of the bones of the body. */
  readonly lineWidth: number;
  /** The radius of a joint. */
  readonly jointRadius: number;
};

/**
 * The state of the detector that the overlay draws.
 */
export type DetectorOverlayState = {
  /** The exercise the user is doing. */
  readonly exerciseId: ExerciseId;
  /**
   * The rules that are broken right now.
   *
   * The joints a broken rule reads turn red: the user sees where the problem
   * is before the coach finishes the sentence.
   */
  readonly activeRuleIds: readonly string[];
  /** Whether the body is visible enough to be measured. */
  readonly isConfident: boolean;
};

/**
 * The styles of the skeleton, for the current state of the detector.
 *
 * The function is pure, so the appearance of the overlay can be tested
 * without a camera.
 */
export function detectorSkeletonOptions(
  state: DetectorOverlayState,
  theme: DetectorOverlayTheme,
): SkeletonOptions {
  const broken = new Set(
    state.activeRuleIds.flatMap((ruleId) => RULE_JOINTS[ruleId] ?? []),
  );

  const joints: Partial<Record<LandmarkName, JointStyle>> = {};

  for (const joint of EXERCISE_JOINTS[state.exerciseId]) {
    joints[joint] = {
      color: broken.has(joint) ? theme.warning : theme.focus,
      radius: theme.jointRadius + 1,
    };
  }

  return {
    color: state.isConfident ? theme.good : theme.warning,
    lineWidth: theme.lineWidth,
    jointRadius: theme.jointRadius,
    joints,
  };
}

/**
 * The joints a rule reads.
 */
export function jointsOfRule(ruleId: string): readonly LandmarkName[] {
  return RULE_JOINTS[ruleId] ?? [];
}

/**
 * The joints an exercise measures.
 */
export function jointsOfExercise(
  exerciseId: ExerciseId,
): readonly LandmarkName[] {
  return EXERCISE_JOINTS[exerciseId];
}
