/**
 * The landmarks of a pose and the features derived from them.
 *
 * The feature extraction is the boundary between the pose detector and the
 * exercise logic: the tracker never touches a raw landmark, it only reads the
 * features.
 */

import type { Point } from "./geometry";
import { calculateAngle, normalizedLateralOffset, tiltFromVertical } from "./geometry";

/**
 * The indexes of the MediaPipe pose landmarks.
 *
 * Only the landmarks the supported exercises need are named. The numbers are
 * the ones of the MediaPipe pose landmark model, so a landmark can be read
 * without a lookup table.
 */
export const LANDMARK = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

/** A landmark of a pose, as the detector produces it. */
export type PoseLandmark = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};

/** The features a form rule reads. */
export type PoseFeatures = {
  /** The knee angle of the left leg, in degrees. */
  leftKneeAngle: number;
  /** The knee angle of the right leg, in degrees. */
  rightKneeAngle: number;
  /** The elbow angle of the left arm, in degrees. */
  leftElbowAngle: number;
  /** The elbow angle of the right arm, in degrees. */
  rightElbowAngle: number;
  /** The shoulder angle of the left arm, in degrees. */
  leftShoulderAngle: number;
  /** The shoulder angle of the right arm, in degrees. */
  rightShoulderAngle: number;
  /** The tilt of the torso against the vertical, in degrees. */
  torsoLean: number;
  /**
   * The difference between the two knee angles, in degrees.
   *
   * A positive value means the left knee is bent deeper than the right one.
   * The asymmetry is what a collapsing knee produces in a side view.
   */
  kneeAsymmetry: number;
  /**
   * The height of the heels relative to the ankles, normalized by the length
   * of the lower leg. A positive value means the heels left the ground.
   */
  heelLift: number;
  /** The average visibility of the landmarks the features were built from. */
  confidence: number;
};

/**
 * The features that could not be extracted, and why.
 *
 * The tracker never guesses a missing feature: an unreliable pose produces a
 * guidance message instead of a correction.
 */
export type FeatureFailure = {
  reason: "LOW_CONFIDENCE" | "MISSING_LANDMARK";
  /** The landmarks that were missing or unreliable. */
  landmarks: number[];
};

/**
 * Check whether every required landmark of a frame is reliable enough.
 *
 * A landmark below the visibility threshold is treated as missing: the coach
 * asks the user to fix the camera position instead of inventing a correction.
 */
export function canEvaluatePose(
  landmarks: PoseLandmark[],
  required: number[],
  minimumVisibility: number,
): boolean {
  return required.every((index) => {
    const landmark = landmarks[index];

    if (!landmark) {
      return false;
    }

    return (landmark.visibility ?? 1) >= minimumVisibility;
  });
}

/**
 * The landmarks that are missing or unreliable in a frame.
 */
export function unreliableLandmarks(
  landmarks: PoseLandmark[],
  required: number[],
  minimumVisibility: number,
): number[] {
  return required.filter((index) => {
    const landmark = landmarks[index];

    if (!landmark) {
      return true;
    }

    return (landmark.visibility ?? 1) < minimumVisibility;
  });
}

/**
 * Extract the features of a pose.
 *
 * @returns The features, or the reason why they could not be extracted.
 */
export function extractFeatures(
  landmarks: PoseLandmark[],
  required: number[],
  minimumVisibility: number,
): { features: PoseFeatures } | { failure: FeatureFailure } {
  const unreliable = unreliableLandmarks(
    landmarks,
    required,
    minimumVisibility,
  );

  if (unreliable.length > 0) {
    return {
      failure: { reason: "LOW_CONFIDENCE", landmarks: unreliable },
    };
  }

  const at = (index: number): Point => {
    const landmark = landmarks[index]!;
    return { x: landmark.x, y: landmark.y, z: landmark.z };
  };

  const leftShoulder = at(LANDMARK.LEFT_SHOULDER);
  const rightShoulder = at(LANDMARK.RIGHT_SHOULDER);
  const leftHip = at(LANDMARK.LEFT_HIP);
  const rightHip = at(LANDMARK.RIGHT_HIP);
  const leftKnee = at(LANDMARK.LEFT_KNEE);
  const rightKnee = at(LANDMARK.RIGHT_KNEE);
  const leftAnkle = at(LANDMARK.LEFT_ANKLE);
  const rightAnkle = at(LANDMARK.RIGHT_ANKLE);
  const leftElbow = at(LANDMARK.LEFT_ELBOW);
  const rightElbow = at(LANDMARK.RIGHT_ELBOW);
  const leftWrist = at(LANDMARK.LEFT_WRIST);
  const rightWrist = at(LANDMARK.RIGHT_WRIST);
  const leftHeel = at(LANDMARK.LEFT_HEEL);
  const rightHeel = at(LANDMARK.RIGHT_HEEL);

  const hipWidth = Math.hypot(
    rightHip.x - leftHip.x,
    rightHip.y - leftHip.y,
  );

  const lowerLegLength = Math.hypot(
    leftKnee.x - leftAnkle.x,
    leftKnee.y - leftAnkle.y,
  );

  const rightLowerLegLength = Math.hypot(
    rightKnee.x - rightAnkle.x,
    rightKnee.y - rightAnkle.y,
  );

  const visibilityOf = (index: number): number =>
    landmarks[index]?.visibility ?? 1;

  const confidence =
    required.reduce((total, index) => total + visibilityOf(index), 0) /
    required.length;

  const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
  const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);

  return {
    features: {
      leftKneeAngle,
      rightKneeAngle,
      leftElbowAngle: calculateAngle(leftShoulder, leftElbow, leftWrist),
      rightElbowAngle: calculateAngle(rightShoulder, rightElbow, rightWrist),
      leftShoulderAngle: calculateAngle(leftHip, leftShoulder, leftElbow),
      rightShoulderAngle: calculateAngle(rightHip, rightShoulder, rightElbow),
      torsoLean: tiltFromVertical(
        { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 },
        {
          x: (leftShoulder.x + rightShoulder.x) / 2,
          y: (leftShoulder.y + rightShoulder.y) / 2,
        },
      ),
      kneeAsymmetry: leftKneeAngle - rightKneeAngle,
      heelLift:
        lowerLegLength === 0
          ? 0
          : Math.max(
              0,
              (leftHeel.y - leftAnkle.y) / lowerLegLength,
              (rightHeel.y - rightAnkle.y) /
                Math.max(rightLowerLegLength, 0.0001),
            ),
      confidence,
    },
  };
}

/**
 * The lateral offset of the knee relative to the hip.
 *
 * A knee that moves towards the centre line of the body is a valgus. The
 * offset is expressed in the same unit as the distance between the hips, so
 * the value does not depend on the distance to the camera.
 */
export function kneeValgusOffset(
  landmarks: PoseLandmark[],
  side: "LEFT" | "RIGHT",
): number {
  const kneeIndex =
    side === "LEFT" ? LANDMARK.LEFT_KNEE : LANDMARK.RIGHT_KNEE;
  const hipIndex = side === "LEFT" ? LANDMARK.LEFT_HIP : LANDMARK.RIGHT_HIP;
  const shoulderIndex =
    side === "LEFT" ? LANDMARK.LEFT_SHOULDER : LANDMARK.RIGHT_SHOULDER;
  const oppositeShoulderIndex =
    side === "LEFT" ? LANDMARK.RIGHT_SHOULDER : LANDMARK.LEFT_SHOULDER;

  const knee = landmarks[kneeIndex];
  const hip = landmarks[hipIndex];
  const shoulder = landmarks[shoulderIndex];
  const oppositeShoulder = landmarks[oppositeShoulderIndex];

  if (!knee || !hip || !shoulder || !oppositeShoulder) {
    return 0;
  }

  return normalizedLateralOffset(
    { x: knee.x, y: knee.y },
    { x: hip.x, y: hip.y },
    { x: shoulder.x, y: shoulder.y },
    { x: oppositeShoulder.x, y: oppositeShoulder.y },
  );
}
