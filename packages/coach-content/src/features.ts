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
   * The angle the trunk is turned about the vertical axis, in degrees.
   *
   * A twisted trunk turns the shoulders away from the camera, so the width
   * of the shoulders shrinks while the width of the hips does not. The
   * angle is the arc cosine of the ratio of the two widths, so it needs no
   * new landmark.
   */
  trunkTwistAngle: number;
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
  /** The angle shoulder–hip–knee of the left side, in degrees. 180 is straight. */
  leftHipAngle: number;
  /** The angle shoulder–hip–knee of the right side, in degrees. */
  rightHipAngle: number;
  /**
   * The angle of the line hip → shoulder above the horizontal, in degrees.
   *
   * 0 is a trunk lying flat, 90 an upright trunk, and a negative value a
   * trunk whose shoulders are lower than its hips. The value does not depend
   * on the side the head is on.
   */
  trunkElevation: number;
  /**
   * The angle of the line ankle → hip above the horizontal, in degrees, from
   * 0 to 90.
   *
   * It tells a body on the floor (close to 0) from a standing body (close to
   * 90), so a floor exercise never counts the user lying down.
   */
  legElevation: number;
  /**
   * How far the hips leave the straight line shoulder → ankle, in degrees.
   *
   * It is `180 − angle(shoulder, hip, ankle)`, signed: positive when the hips
   * are below the line (they sag), negative when they are above it (a pike).
   * It is the measurement of a plank and of a push-up, whatever the
   * inclination of the body in the frame.
   */
  bodyLineDeviation: number;
  /** The height of the left heel above the toes, divided by the shin. */
  leftHeelRaise: number;
  /** The height of the right heel above the toes, divided by the shin. */
  rightHeelRaise: number;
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

  const hipCenter = {
    x: (leftHip.x + rightHip.x) / 2,
    y: (leftHip.y + rightHip.y) / 2,
  };
  const shoulderCenter = {
    x: (leftShoulder.x + rightShoulder.x) / 2,
    y: (leftShoulder.y + rightShoulder.y) / 2,
  };
  const ankleCenter = {
    x: (leftAnkle.x + rightAnkle.x) / 2,
    y: (leftAnkle.y + rightAnkle.y) / 2,
  };

  // The image y axis points down, so a shoulder above the hip has a smaller y.
  const trunkElevation = elevationDegrees(
    hipCenter.y - shoulderCenter.y,
    shoulderCenter.x - hipCenter.x,
  );
  const legElevation = Math.abs(
    elevationDegrees(ankleCenter.y - hipCenter.y, ankleCenter.x - hipCenter.x),
  );

  /**
   * The height of a heel above the toes, as a share of the shin.
   *
   * The toes stay on the floor during a calf raise, so they are the
   * reference: the raise does not depend on how far the user stands.
   */
  const heelRaiseOf = (
    heelIndex: number,
    toeIndex: number,
    shinLength: number,
  ): number => {
    const heel = landmarks[heelIndex];
    const toe = landmarks[toeIndex];

    if (!heel || !toe || shinLength === 0) {
      return 0;
    }

    return (toe.y - heel.y) / shinLength;
  };

  return {
    features: {
      leftKneeAngle,
      rightKneeAngle,
      leftElbowAngle: calculateAngle(leftShoulder, leftElbow, leftWrist),
      rightElbowAngle: calculateAngle(rightShoulder, rightElbow, rightWrist),
      leftShoulderAngle: calculateAngle(leftHip, leftShoulder, leftElbow),
      rightShoulderAngle: calculateAngle(rightHip, rightShoulder, rightElbow),
      trunkTwistAngle: trunkTwistAngleOf(
        Math.hypot(
          rightShoulder.x - leftShoulder.x,
          rightShoulder.y - leftShoulder.y,
        ),
        hipWidth,
      ),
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
      leftHipAngle: calculateAngle(leftShoulder, leftHip, leftKnee),
      rightHipAngle: calculateAngle(rightShoulder, rightHip, rightKnee),
      trunkElevation,
      legElevation,
      bodyLineDeviation: bodyLineDeviationOf(shoulderCenter, hipCenter, ankleCenter),
      leftHeelRaise: heelRaiseOf(
        LANDMARK.LEFT_HEEL,
        LANDMARK.LEFT_FOOT_INDEX,
        lowerLegLength,
      ),
      rightHeelRaise: heelRaiseOf(
        LANDMARK.RIGHT_HEEL,
        LANDMARK.RIGHT_FOOT_INDEX,
        rightLowerLegLength,
      ),
      confidence,
    },
  };
}

/**
 * The angle the trunk is turned about the vertical axis, in degrees.
 *
 * The shoulders and the hips are the two widths of the body. A twisted
 * trunk shrinks the width of the shoulders and leaves the width of the
 * hips alone, so the ratio of the two reads the twist. A body seen from
 * the side has no width at all, and it is never twisted.
 */
function trunkTwistAngleOf(
  shoulderWidth: number,
  hipWidth: number,
): number {
  if (shoulderWidth <= 0 || hipWidth <= 0) {
    return 0;
  }

  const ratio = Math.max(0, Math.min(1, shoulderWidth / hipWidth));

  return (Math.acos(ratio) * 180) / Math.PI;
}

/**
 * The signed deviation of the hip from the line shoulder → ankle, in degrees.
 *
 * Positive when the hip is below the line in the image (the y axis points
 * down), negative when it is above it.
 */
function bodyLineDeviationOf(shoulder: Point, hip: Point, ankle: Point): number {
  const magnitude = 180 - calculateAngle(shoulder, hip, ankle);

  if (magnitude === 180) {
    // A degenerate pose: the angle could not be measured.
    return 0;
  }

  const lineX = ankle.x - shoulder.x;
  const lineY = ankle.y - shoulder.y;
  const lengthSquared = lineX ** 2 + lineY ** 2;

  if (lengthSquared === 0) {
    return 0;
  }

  const ratio = ((hip.x - shoulder.x) * lineX + (hip.y - shoulder.y) * lineY) / lengthSquared;
  const projectedY = shoulder.y + ratio * lineY;

  return hip.y >= projectedY ? magnitude : -magnitude;
}

/**
 * The angle of a segment above the horizontal, in degrees.
 *
 * @param rise The height the segment climbs, positive upwards.
 * @param run The horizontal length of the segment, in either direction.
 */
function elevationDegrees(rise: number, run: number): number {
  if (rise === 0 && run === 0) {
    return 0;
  }

  return (Math.atan2(rise, Math.abs(run)) * 180) / Math.PI;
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
