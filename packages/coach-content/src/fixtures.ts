/**
 * The pose test fixtures.
 *
 * The fixtures are anonymized numeric landmark sequences. They replay a
 * movement through the tracker, so the rep counting and the form detection can
 * be tested without a camera and without a device.
 *
 * The landmarks are generated from a simple body model. The model uses the
 * image plane as the sagittal plane, the way a side camera sees the user: the
 * x axis points forwards and the y axis points down. The joints are placed so
 * that the angle the features read is the angle the fixture asked for.
 */

import type { PoseLandmark } from "./features";
import { LANDMARK } from "./features";

/** The frame rate the fixtures are generated at. */
export const FIXTURE_FRAME_INTERVAL_MS = 33;

/**
 * A body model in the normalized image space.
 *
 * The two legs are projected on top of each other, the way a side camera sees
 * them. A fixture that needs an asymmetry between the legs simply asks for
 * two different knee angles.
 */
type BodyModel = {
  /** The knee angle of the left leg, in degrees. */
  leftKneeAngle: number;
  /** The knee angle of the right leg, in degrees. */
  rightKneeAngle: number;
  /** The elbow angle, in degrees. */
  elbowAngle: number;
  /** The tilt of the torso, in degrees. */
  torsoLean: number;
  /** The height of the heels relative to the ankles. */
  heelLift: number;
  /** The visibility of every landmark. */
  visibility: number;
};

/** The default body of the fixtures: standing, straight, fully visible. */
const STANDING_BODY: BodyModel = {
  leftKneeAngle: 175,
  rightKneeAngle: 175,
  elbowAngle: 170,
  torsoLean: 0,
  heelLift: 0,
  visibility: 0.95,
};

/** The length of the thigh, in the normalized image space. */
const THIGH_LENGTH = 0.16;

/** The length of the shin, in the normalized image space. */
const SHIN_LENGTH = 0.16;

/** The length of the torso, in the normalized image space. */
const TORSO_LENGTH = 0.2;

/** The length of the upper arm, in the normalized image space. */
const UPPER_ARM_LENGTH = 0.12;

/** The length of the forearm, in the normalized image space. */
const FOREARM_LENGTH = 0.12;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * The joints of one leg.
 *
 * The thigh leaves the hip forwards and the shin leaves the knee backwards,
 * so the angle between the hip, the knee and the ankle is the knee angle.
 */
function buildLeg(
  hip: { x: number; y: number },
  kneeAngle: number,
): { knee: { x: number; y: number }; ankle: { x: number; y: number } } {
  const deviation = radians((180 - kneeAngle) / 2);

  const knee = {
    x: hip.x + Math.sin(deviation) * THIGH_LENGTH,
    y: hip.y + Math.cos(deviation) * THIGH_LENGTH,
  };

  const ankle = {
    x: knee.x - Math.sin(deviation) * SHIN_LENGTH,
    y: knee.y + Math.cos(deviation) * SHIN_LENGTH,
  };

  return { knee, ankle };
}

/**
 * Build the landmarks of a body.
 */
function buildLandmarks(body: BodyModel): PoseLandmark[] {
  const landmarks: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: body.visibility,
  }));

  const hip = { x: 0.42, y: 0.62 };

  // The torso leans forwards, so the shoulders move away from the hips.
  const shoulder = {
    x: hip.x + Math.sin(radians(body.torsoLean)) * TORSO_LENGTH,
    y: hip.y - Math.cos(radians(body.torsoLean)) * TORSO_LENGTH,
  };

  const leftLeg = buildLeg(hip, body.leftKneeAngle);
  const rightLeg = buildLeg(hip, body.rightKneeAngle);

  const put = (index: number, point: { x: number; y: number }): void => {
    landmarks[index] = {
      x: point.x,
      y: point.y,
      z: 0,
      visibility: body.visibility,
    };
  };

  // The torso.
  put(LANDMARK.LEFT_HIP, hip);
  put(LANDMARK.RIGHT_HIP, hip);
  put(LANDMARK.LEFT_SHOULDER, shoulder);
  put(LANDMARK.RIGHT_SHOULDER, shoulder);
  put(LANDMARK.NOSE, { x: shoulder.x, y: shoulder.y - 0.08 });

  // The legs.
  put(LANDMARK.LEFT_KNEE, leftLeg.knee);
  put(LANDMARK.RIGHT_KNEE, rightLeg.knee);
  put(LANDMARK.LEFT_ANKLE, leftLeg.ankle);
  put(LANDMARK.RIGHT_ANKLE, rightLeg.ankle);
  put(LANDMARK.LEFT_HEEL, {
    x: leftLeg.ankle.x,
    y: leftLeg.ankle.y + body.heelLift,
  });
  put(LANDMARK.RIGHT_HEEL, {
    x: rightLeg.ankle.x,
    y: rightLeg.ankle.y + body.heelLift,
  });
  put(LANDMARK.LEFT_FOOT_INDEX, {
    x: leftLeg.ankle.x - 0.04,
    y: leftLeg.ankle.y + body.heelLift,
  });
  put(LANDMARK.RIGHT_FOOT_INDEX, {
    x: rightLeg.ankle.x + 0.04,
    y: rightLeg.ankle.y + body.heelLift,
  });

  // The arms.
  const armDeviation = radians((180 - body.elbowAngle) / 2);

  const leftElbow = {
    x: shoulder.x - Math.sin(armDeviation) * UPPER_ARM_LENGTH,
    y: shoulder.y + Math.cos(armDeviation) * UPPER_ARM_LENGTH,
  };
  const leftWrist = {
    x: leftElbow.x - Math.sin(armDeviation) * FOREARM_LENGTH,
    y: leftElbow.y + Math.cos(armDeviation) * FOREARM_LENGTH,
  };

  const rightElbow = {
    x: shoulder.x + Math.sin(armDeviation) * UPPER_ARM_LENGTH,
    y: shoulder.y + Math.cos(armDeviation) * UPPER_ARM_LENGTH,
  };
  const rightWrist = {
    x: rightElbow.x + Math.sin(armDeviation) * FOREARM_LENGTH,
    y: rightElbow.y + Math.cos(armDeviation) * FOREARM_LENGTH,
  };

  put(LANDMARK.LEFT_ELBOW, leftElbow);
  put(LANDMARK.RIGHT_ELBOW, rightElbow);
  put(LANDMARK.LEFT_WRIST, leftWrist);
  put(LANDMARK.RIGHT_WRIST, rightWrist);

  return landmarks;
}

/**
 * Interpolate between two bodies.
 */
function interpolate(from: BodyModel, to: BodyModel, ratio: number): BodyModel {
  const mix = (a: number, b: number) => a + (b - a) * ratio;

  return {
    leftKneeAngle: mix(from.leftKneeAngle, to.leftKneeAngle),
    rightKneeAngle: mix(from.rightKneeAngle, to.rightKneeAngle),
    elbowAngle: mix(from.elbowAngle, to.elbowAngle),
    torsoLean: mix(from.torsoLean, to.torsoLean),
    heelLift: mix(from.heelLift, to.heelLift),
    visibility: mix(from.visibility, to.visibility),
  };
}

/**
 * A step of a movement: the body moves from one state to another.
 */
type MovementStep = {
  /** The body at the end of the step. */
  to: Partial<BodyModel>;
  /** How long the step lasts, in milliseconds. */
  durationMs: number;
};

/**
 * Build the frames of a movement.
 *
 * The movement starts with `holdMs` in the start position and ends with
 * `holdMs` in the final position, so the tracker has a stable reference
 * before and after the movement. Without the trailing hold the smoothed
 * landmarks would still be catching up when the movement ends.
 */
export function buildMovement(
  start: Partial<BodyModel>,
  steps: MovementStep[],
  holdMs = 500,
): PoseLandmark[][] {
  const frames: PoseLandmark[][] = [];

  const holdFrames = Math.round(holdMs / FIXTURE_FRAME_INTERVAL_MS);
  const startBody: BodyModel = { ...STANDING_BODY, ...start };

  for (let index = 0; index < holdFrames; index += 1) {
    frames.push(buildLandmarks(startBody));
  }

  let current = startBody;

  for (const step of steps) {
    const target: BodyModel = { ...current, ...step.to };
    const stepFrames = Math.max(
      1,
      Math.round(step.durationMs / FIXTURE_FRAME_INTERVAL_MS),
    );

    for (let index = 1; index <= stepFrames; index += 1) {
      frames.push(buildLandmarks(interpolate(current, target, index / stepFrames)));
    }

    current = target;
  }

  for (let index = 0; index < holdFrames; index += 1) {
    frames.push(buildLandmarks(current));
  }

  return frames;
}

/**
 * Add a small noise to a sequence of frames.
 *
 * The noise simulates the jitter of a real camera and of a real body.
 */
export function addNoise(
  frames: PoseLandmark[][],
  amplitude = 0.004,
): PoseLandmark[][] {
  return frames.map((frame) =>
    frame.map((landmark) => ({
      ...landmark,
      x: landmark.x + (Math.random() - 0.5) * amplitude,
      y: landmark.y + (Math.random() - 0.5) * amplitude,
    })),
  );
}

/** A full squat, from the standing position and back. */
export const VALID_SQUAT = buildMovement(
  {},
  [
    { to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 900 },
    { to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 600 },
    { to: { leftKneeAngle: 175, rightKneeAngle: 175 }, durationMs: 900 },
  ],
);

/** A squat that never reaches the depth of the profile. */
export const SHALLOW_SQUAT = buildMovement(
  {},
  [
    { to: { leftKneeAngle: 130, rightKneeAngle: 130 }, durationMs: 700 },
    { to: { leftKneeAngle: 130, rightKneeAngle: 130 }, durationMs: 500 },
    { to: { leftKneeAngle: 175, rightKneeAngle: 175 }, durationMs: 700 },
  ],
);

/**
 * A squat that is faster than the tempo of the profile expects.
 *
 * The descent lasts 380 milliseconds, which is below the 400 milliseconds the
 * profile allows.
 */
export const FAST_SQUAT = buildMovement(
  {},
  [
    { to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 380 },
    { to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 150 },
    { to: { leftKneeAngle: 175, rightKneeAngle: 175 }, durationMs: 500 },
  ],
);

/**
 * A squat with the knees collapsing towards each other.
 *
 * The collapse shows as an asymmetry between the two legs: one knee folds
 * deeper than the other.
 */
export const KNEE_ALIGNMENT_SQUAT = buildMovement(
  {},
  [
    { to: { leftKneeAngle: 85, rightKneeAngle: 115 }, durationMs: 900 },
    { to: { leftKneeAngle: 85, rightKneeAngle: 115 }, durationMs: 700 },
    { to: { leftKneeAngle: 175, rightKneeAngle: 175 }, durationMs: 900 },
  ],
);

/** A squat with the torso leaning too far forward. */
export const LEANING_SQUAT = buildMovement(
  {},
  [
    {
      to: { leftKneeAngle: 85, rightKneeAngle: 85, torsoLean: 60 },
      durationMs: 900,
    },
    {
      to: { leftKneeAngle: 85, rightKneeAngle: 85, torsoLean: 60 },
      durationMs: 700,
    },
    {
      to: { leftKneeAngle: 175, rightKneeAngle: 175, torsoLean: 60 },
      durationMs: 900,
    },
  ],
);

/** A body that is only half visible. */
export const PARTIAL_VISIBILITY = buildMovement(
  { visibility: 0.2 },
  [{ to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 900 }],
);

/** A body that leaves the frame in the middle of the movement. */
export const LEAVING_THE_FRAME = [
  ...buildMovement(
    {},
    [{ to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 600 }],
  ),
  ...buildMovement(
    { visibility: 0.1 },
    [{ to: { leftKneeAngle: 175, rightKneeAngle: 175 }, durationMs: 600 }],
  ),
];

/** A movement that happens before the first repetition starts. */
export const MOVEMENT_BEFORE_THE_FIRST_REP = buildMovement(
  {},
  [
    { to: { leftKneeAngle: 140, rightKneeAngle: 140 }, durationMs: 400 },
    { to: { leftKneeAngle: 175, rightKneeAngle: 175 }, durationMs: 400 },
  ],
);

/** A squat that pauses at the bottom. */
export const PAUSE_AT_THE_BOTTOM = buildMovement(
  {},
  [
    { to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 900 },
    { to: { leftKneeAngle: 85, rightKneeAngle: 85 }, durationMs: 1_200 },
    { to: { leftKneeAngle: 175, rightKneeAngle: 175 }, durationMs: 900 },
  ],
);

/** A sequence that crosses the threshold again and again without moving. */
export const REPEATED_NOISY_THRESHOLD = buildMovement(
  {},
  Array.from({ length: 12 }, () => ({
    to: { leftKneeAngle: 99, rightKneeAngle: 99 },
    durationMs: 60,
  })),
);

/**
 * A body described by the direction of its segments.
 *
 * The model of `BodyModel` keeps the ankle under the hip, which is what a
 * standing body does. The exercises on the floor and the hinges need a body
 * that can lie down, so this model places every segment by its direction
 * instead.
 *
 * A direction is an angle in degrees, measured with the y axis pointing up:
 * 0 is forwards (towards +x), 90 is up, 180 is backwards and 270 is down.
 */
type SegmentBody = {
  /** The direction of the line hip → shoulder. */
  trunk: number;
  /** The direction of the line hip → knee. */
  leftThigh: number;
  rightThigh: number;
  /** The direction of the line knee → ankle. */
  leftShin: number;
  rightShin: number;
  /** The direction of the line shoulder → elbow. */
  leftUpperArm: number;
  rightUpperArm: number;
  /** The direction of the line elbow → wrist. */
  leftForearm: number;
  rightForearm: number;
  /** The height of the heel above the toes, as a share of the shin. */
  leftHeelRaise: number;
  rightHeelRaise: number;
  /**
   * Half of the width of the body.
   *
   * 0 is a side view: the two sides are projected on top of each other. A
   * front view sets the left side at `-halfWidth` and the right side at
   * `+halfWidth`.
   */
  halfWidth: number;
  /**
   * The rotation of the shoulders about the vertical axis, in degrees.
   *
   * A twisted trunk turns the shoulders away from the camera, so the width
   * of the shoulders shrinks while the width of the hips does not. The
   * ratio of the two is what a front camera can read.
   */
  trunkTwist: number;
  /**
   * The rotation of the hips about the vertical axis, in degrees.
   *
   * A twist that carries the hips along with the shoulders is a twist of
   * the whole body, not of the trunk.
   */
  hipTwist: number;
  visibility: number;
};

/** The standing body of the segment model. */
const STANDING_SEGMENTS: SegmentBody = {
  trunk: 90,
  leftThigh: 270,
  rightThigh: 270,
  leftShin: 270,
  rightShin: 270,
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
  leftHeelRaise: 0,
  rightHeelRaise: 0,
  halfWidth: 0,
  trunkTwist: 0,
  hipTwist: 0,
  visibility: 0.95,
};

function direction(degrees: number): { x: number; y: number } {
  // The image y axis points down, so "up" is a negative y.
  return { x: Math.cos(radians(degrees)), y: -Math.sin(radians(degrees)) };
}

function along(
  from: { x: number; y: number },
  degrees: number,
  length: number,
): { x: number; y: number } {
  const unit = direction(degrees);

  return { x: from.x + unit.x * length, y: from.y + unit.y * length };
}

function buildSegmentLandmarks(body: SegmentBody): PoseLandmark[] {
  const landmarks: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: body.visibility,
  }));

  const put = (index: number, point: { x: number; y: number }): void => {
    landmarks[index] = { x: point.x, y: point.y, z: 0, visibility: body.visibility };
  };

  const center = { x: 0.5, y: 0.55 };
  const trunk = along({ x: 0, y: 0 }, body.trunk, TORSO_LENGTH);

  /**
   * The lateral offset of a side, after the twist.
   *
   * A twisted body turns away from the camera, so the width of the body
   * shrinks by the cosine of the twist. The shoulders and the hips are
   * twisted independently, so a twist of the trunk alone shrinks the
   * shoulders and leaves the hips alone.
   */
  const offsetOf = (side: -1 | 1, twist: number): number =>
    side * body.halfWidth * Math.cos(radians(twist));

  const sides = [
    {
      offset: offsetOf(-1, body.hipTwist),
      shoulderOffset: offsetOf(-1, body.trunkTwist),
      thigh: body.leftThigh,
      shin: body.leftShin,
      upperArm: body.leftUpperArm,
      forearm: body.leftForearm,
      heelRaise: body.leftHeelRaise,
      index: {
        hip: LANDMARK.LEFT_HIP,
        shoulder: LANDMARK.LEFT_SHOULDER,
        knee: LANDMARK.LEFT_KNEE,
        ankle: LANDMARK.LEFT_ANKLE,
        heel: LANDMARK.LEFT_HEEL,
        toe: LANDMARK.LEFT_FOOT_INDEX,
        elbow: LANDMARK.LEFT_ELBOW,
        wrist: LANDMARK.LEFT_WRIST,
      },
    },
    {
      offset: offsetOf(1, body.hipTwist),
      shoulderOffset: offsetOf(1, body.trunkTwist),
      thigh: body.rightThigh,
      shin: body.rightShin,
      upperArm: body.rightUpperArm,
      forearm: body.rightForearm,
      heelRaise: body.rightHeelRaise,
      index: {
        hip: LANDMARK.RIGHT_HIP,
        shoulder: LANDMARK.RIGHT_SHOULDER,
        knee: LANDMARK.RIGHT_KNEE,
        ankle: LANDMARK.RIGHT_ANKLE,
        heel: LANDMARK.RIGHT_HEEL,
        toe: LANDMARK.RIGHT_FOOT_INDEX,
        elbow: LANDMARK.RIGHT_ELBOW,
        wrist: LANDMARK.RIGHT_WRIST,
      },
    },
  ];

  for (const side of sides) {
    const hip = { x: center.x + side.offset, y: center.y };
    const shoulder = {
      x: hip.x + trunk.x + (side.shoulderOffset - side.offset),
      y: hip.y + trunk.y,
    };
    const knee = along(hip, side.thigh, THIGH_LENGTH);
    const ankle = along(knee, side.shin, SHIN_LENGTH);
    const elbow = along(shoulder, side.upperArm, UPPER_ARM_LENGTH);
    const wrist = along(elbow, side.forearm, FOREARM_LENGTH);

    // The toes stay on the floor; the heel rises above them.
    const toe = { x: ankle.x + 0.05, y: ankle.y + 0.02 };
    const heel = { x: ankle.x - 0.015, y: toe.y - side.heelRaise * SHIN_LENGTH };

    put(side.index.hip, hip);
    put(side.index.shoulder, shoulder);
    put(side.index.knee, knee);
    put(side.index.ankle, ankle);
    put(side.index.heel, heel);
    put(side.index.toe, toe);
    put(side.index.elbow, elbow);
    put(side.index.wrist, wrist);
  }

  return landmarks;
}

/**
 * Build the frames of a movement of the segment model.
 *
 * The frames follow the same shape as `buildMovement`: a hold at the start,
 * the steps, and a hold at the end.
 */
export function buildSegmentMovement(
  start: Partial<SegmentBody>,
  steps: { to: Partial<SegmentBody>; durationMs: number }[],
  holdMs = 500,
): PoseLandmark[][] {
  const frames: PoseLandmark[][] = [];
  const holdFrames = Math.round(holdMs / FIXTURE_FRAME_INTERVAL_MS);
  const startBody: SegmentBody = { ...STANDING_SEGMENTS, ...start };

  for (let index = 0; index < holdFrames; index += 1) {
    frames.push(buildSegmentLandmarks(startBody));
  }

  let current = startBody;

  for (const step of steps) {
    const target: SegmentBody = { ...current, ...step.to };
    const stepFrames = Math.max(1, Math.round(step.durationMs / FIXTURE_FRAME_INTERVAL_MS));

    for (let index = 1; index <= stepFrames; index += 1) {
      const ratio = index / stepFrames;
      const mixed = Object.fromEntries(
        (Object.keys(target) as (keyof SegmentBody)[]).map((key) => [
          key,
          current[key] + (target[key] - current[key]) * ratio,
        ]),
      ) as SegmentBody;

      frames.push(buildSegmentLandmarks(mixed));
    }

    current = target;
  }

  for (let index = 0; index < holdFrames; index += 1) {
    frames.push(buildSegmentLandmarks(current));
  }

  return frames;
}

/** Lying on the back, knees bent, feet on the floor. */
const SUPINE_KNEES_BENT: Partial<SegmentBody> = {
  trunk: 180,
  leftThigh: 50,
  rightThigh: 50,
  leftShin: 290,
  rightShin: 290,
  leftUpperArm: 0,
  rightUpperArm: 0,
  leftForearm: 0,
  rightForearm: 0,
};

/** Lying face down, arms along the body. */
const PRONE: Partial<SegmentBody> = {
  trunk: 180,
  leftThigh: 0,
  rightThigh: 0,
  leftShin: 0,
  rightShin: 0,
  leftUpperArm: 0,
  rightUpperArm: 0,
  leftForearm: 0,
  rightForearm: 0,
};

/** The top of a knee push-up: knees on the floor, arms straight. */
const KNEE_PUSH_UP_TOP: Partial<SegmentBody> = {
  trunk: 160,
  leftThigh: 340,
  rightThigh: 340,
  leftShin: 10,
  rightShin: 10,
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
};

/** A front view, standing, arms hanging slightly away from the body. */
const FRONT_STANDING: Partial<SegmentBody> = {
  halfWidth: 0.06,
  leftUpperArm: 260,
  rightUpperArm: 280,
  leftForearm: 260,
  rightForearm: 280,
};

const GLUTE_BRIDGE_TOP = { trunk: 195, leftThigh: 20, rightThigh: 20 };

const VALID_GLUTE_BRIDGE = buildSegmentMovement(SUPINE_KNEES_BENT, [
  { to: GLUTE_BRIDGE_TOP, durationMs: 900 },
  { to: GLUTE_BRIDGE_TOP, durationMs: 600 },
  { to: SUPINE_KNEES_BENT, durationMs: 900 },
]);

const UNEVEN_GLUTE_BRIDGE = buildSegmentMovement(SUPINE_KNEES_BENT, [
  { to: { trunk: 195, leftThigh: 20, rightThigh: 35 }, durationMs: 900 },
  { to: { trunk: 195, leftThigh: 20, rightThigh: 35 }, durationMs: 1_500 },
  { to: SUPINE_KNEES_BENT, durationMs: 900 },
]);

const HIP_HINGE_BOTTOM = { trunk: 20, leftThigh: 280, rightThigh: 280, leftShin: 260, rightShin: 260 };

const VALID_HIP_HINGE = buildSegmentMovement({}, [
  { to: HIP_HINGE_BOTTOM, durationMs: 1_000 },
  { to: HIP_HINGE_BOTTOM, durationMs: 500 },
  { to: STANDING_SEGMENTS, durationMs: 1_000 },
]);

const SQUATTING_HIP_HINGE = buildSegmentMovement({}, [
  { to: { trunk: 50, leftThigh: 320, rightThigh: 320, leftShin: 240, rightShin: 240 }, durationMs: 1_000 },
  { to: { trunk: 50, leftThigh: 320, rightThigh: 320, leftShin: 240, rightShin: 240 }, durationMs: 900 },
  { to: STANDING_SEGMENTS, durationMs: 1_000 },
]);

const VALID_CALF_RAISE = buildSegmentMovement({}, [
  { to: { leftHeelRaise: 0.15, rightHeelRaise: 0.15 }, durationMs: 700 },
  { to: { leftHeelRaise: 0.15, rightHeelRaise: 0.15 }, durationMs: 500 },
  { to: { leftHeelRaise: 0, rightHeelRaise: 0 }, durationMs: 700 },
]);

const UNEVEN_CALF_RAISE = buildSegmentMovement({}, [
  { to: { leftHeelRaise: 0.15, rightHeelRaise: 0.06 }, durationMs: 700 },
  { to: { leftHeelRaise: 0.15, rightHeelRaise: 0.06 }, durationMs: 1_500 },
  { to: { leftHeelRaise: 0, rightHeelRaise: 0 }, durationMs: 700 },
]);

const BENT_KNEES_CALF_RAISE = buildSegmentMovement({}, [
  {
    to: { leftHeelRaise: 0.15, rightHeelRaise: 0.15, leftThigh: 290, rightThigh: 290, leftShin: 250, rightShin: 250 },
    durationMs: 700,
  },
  {
    to: { leftHeelRaise: 0.15, rightHeelRaise: 0.15, leftThigh: 290, rightThigh: 290, leftShin: 250, rightShin: 250 },
    durationMs: 900,
  },
  { to: STANDING_SEGMENTS, durationMs: 700 },
]);

const WALL_SIT_POSITION = { leftThigh: 360, rightThigh: 360 };

const VALID_WALL_SIT = buildSegmentMovement({}, [
  { to: WALL_SIT_POSITION, durationMs: 1_000 },
  { to: WALL_SIT_POSITION, durationMs: 6_000 },
  { to: STANDING_SEGMENTS, durationMs: 1_000 },
]);

const HIGH_WALL_SIT = buildSegmentMovement({}, [
  { to: { leftThigh: 338, rightThigh: 338 }, durationMs: 1_000 },
  { to: { leftThigh: 338, rightThigh: 338 }, durationMs: 3_000 },
  { to: STANDING_SEGMENTS, durationMs: 1_000 },
]);

const LEANING_WALL_SIT = buildSegmentMovement({}, [
  { to: { ...WALL_SIT_POSITION, trunk: 65 }, durationMs: 1_000 },
  { to: { ...WALL_SIT_POSITION, trunk: 65 }, durationMs: 3_000 },
  { to: STANDING_SEGMENTS, durationMs: 1_000 },
]);

const VALID_SIT_UP = buildSegmentMovement(SUPINE_KNEES_BENT, [
  { to: { trunk: 115 }, durationMs: 900 },
  { to: { trunk: 115 }, durationMs: 400 },
  { to: { trunk: 180 }, durationMs: 900 },
]);

const STRAIGHT_LEGS_SIT_UP = buildSegmentMovement(
  { ...SUPINE_KNEES_BENT, leftThigh: 10, rightThigh: 10, leftShin: 350, rightShin: 350 },
  [
    { to: { trunk: 115 }, durationMs: 900 },
    { to: { trunk: 115 }, durationMs: 900 },
    { to: { trunk: 180 }, durationMs: 900 },
  ],
);

const VALID_SUPERMAN = buildSegmentMovement(PRONE, [
  { to: { trunk: 162 }, durationMs: 800 },
  { to: { trunk: 162 }, durationMs: 6_000 },
  { to: { trunk: 180 }, durationMs: 800 },
]);

const HIGH_SUPERMAN = buildSegmentMovement(PRONE, [
  { to: { trunk: 153 }, durationMs: 800 },
  { to: { trunk: 153 }, durationMs: 3_000 },
  { to: { trunk: 180 }, durationMs: 800 },
]);

const KNEE_PUSH_UP_BOTTOM = {
  trunk: 170,
  leftUpperArm: 330,
  rightUpperArm: 330,
  leftForearm: 240,
  rightForearm: 240,
};

const VALID_KNEE_PUSH_UP = buildSegmentMovement(KNEE_PUSH_UP_TOP, [
  { to: KNEE_PUSH_UP_BOTTOM, durationMs: 900 },
  { to: KNEE_PUSH_UP_BOTTOM, durationMs: 400 },
  { to: KNEE_PUSH_UP_TOP, durationMs: 900 },
]);

const BENT_HIPS_KNEE_PUSH_UP = buildSegmentMovement(
  { ...KNEE_PUSH_UP_TOP, leftThigh: 300, rightThigh: 300 },
  [
    { to: KNEE_PUSH_UP_BOTTOM, durationMs: 900 },
    { to: KNEE_PUSH_UP_BOTTOM, durationMs: 1_500 },
    { to: { ...KNEE_PUSH_UP_TOP, leftThigh: 300, rightThigh: 300 }, durationMs: 900 },
  ],
);

const LATERAL_RAISE_TOP = { leftUpperArm: 180, rightUpperArm: 360, leftForearm: 180, rightForearm: 360 };

const VALID_LATERAL_RAISE = buildSegmentMovement(FRONT_STANDING, [
  { to: LATERAL_RAISE_TOP, durationMs: 800 },
  { to: LATERAL_RAISE_TOP, durationMs: 400 },
  { to: FRONT_STANDING, durationMs: 800 },
]);

const UNEVEN_LATERAL_RAISE = buildSegmentMovement(FRONT_STANDING, [
  { to: { ...LATERAL_RAISE_TOP, rightUpperArm: 330, rightForearm: 330 }, durationMs: 800 },
  { to: { ...LATERAL_RAISE_TOP, rightUpperArm: 330, rightForearm: 330 }, durationMs: 900 },
  { to: FRONT_STANDING, durationMs: 800 },
]);

const HIGH_LATERAL_RAISE = buildSegmentMovement(FRONT_STANDING, [
  { to: { leftUpperArm: 150, rightUpperArm: 390, leftForearm: 150, rightForearm: 390 }, durationMs: 800 },
  { to: { leftUpperArm: 150, rightUpperArm: 390, leftForearm: 150, rightForearm: 390 }, durationMs: 900 },
  { to: FRONT_STANDING, durationMs: 800 },
]);

/** A user who stands, then lies down on the back to start a floor exercise. */
const LYING_DOWN = buildSegmentMovement({}, [
  { to: SUPINE_KNEES_BENT, durationMs: 1_500 },
  { to: SUPINE_KNEES_BENT, durationMs: 1_000 },
]);

/**
 * A plank on the hands, filmed from the side: the shoulders a little higher
 * than the ankles and the body straight from the shoulders to the ankles.
 */
const PLANK_POSITION: Partial<SegmentBody> = {
  trunk: 170,
  leftThigh: 350,
  rightThigh: 350,
  leftShin: 350,
  rightShin: 350,
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
};

/** The same plank with the hips sagging by 16 degrees. */
const SAGGING_PLANK_POSITION: Partial<SegmentBody> = {
  ...PLANK_POSITION,
  trunk: 172,
  // 368 is 8 degrees above the horizontal. It is written past 360 so the
  // interpolation from the knees on the floor turns the short way.
  leftThigh: 368,
  rightThigh: 368,
  leftShin: 368,
  rightShin: 368,
};

/** A user on all fours, knees on the floor, before the plank starts. */
const ALL_FOURS: Partial<SegmentBody> = {
  ...PLANK_POSITION,
  trunk: 180,
  leftThigh: 270,
  rightThigh: 270,
  // 360 rather than 0, so the interpolation to the plank (350) turns the
  // short way instead of swinging the shins backwards.
  leftShin: 360,
  rightShin: 360,
};

/** Hold a straight plank for 8 seconds, then drop to the knees. */
const VALID_PLANK = buildSegmentMovement(ALL_FOURS, [
  { to: PLANK_POSITION, durationMs: 800 },
  { to: PLANK_POSITION, durationMs: 8_000 },
  { to: ALL_FOURS, durationMs: 800 },
]);

/** Hold a plank whose hips sag. */
const SAGGING_PLANK = buildSegmentMovement(ALL_FOURS, [
  { to: SAGGING_PLANK_POSITION, durationMs: 800 },
  { to: SAGGING_PLANK_POSITION, durationMs: 6_000 },
  { to: ALL_FOURS, durationMs: 800 },
]);

/** A user who stands still: never a plank, never a push-up. */
const STANDING_STILL = buildSegmentMovement({}, [{ to: {}, durationMs: 8_000 }]);

/** A user who stands and bends the elbows, as in a curl. */
const STANDING_ELBOW_BENDS = buildSegmentMovement({}, [
  { to: { leftForearm: 0, rightForearm: 0 }, durationMs: 900 },
  { to: { leftForearm: 0, rightForearm: 0 }, durationMs: 400 },
  { to: { leftForearm: 270, rightForearm: 270 }, durationMs: 900 },
]);

const PUSH_UP_BOTTOM: Partial<SegmentBody> = {
  leftUpperArm: 330,
  rightUpperArm: 330,
  leftForearm: 240,
  rightForearm: 240,
};

const VALID_PUSH_UP = buildSegmentMovement(PLANK_POSITION, [
  { to: PUSH_UP_BOTTOM, durationMs: 900 },
  { to: PUSH_UP_BOTTOM, durationMs: 400 },
  { to: PLANK_POSITION, durationMs: 900 },
]);

const SAGGING_PUSH_UP = buildSegmentMovement(SAGGING_PLANK_POSITION, [
  { to: PUSH_UP_BOTTOM, durationMs: 900 },
  { to: PUSH_UP_BOTTOM, durationMs: 1_500 },
  { to: SAGGING_PLANK_POSITION, durationMs: 900 },
]);

/**
 * The tricep dip.
 *
 * The hands rest on a chair and the body lowers between the arms. The elbow
 * is the measurement, so the arms are the only thing that moves: the upper
 * arm stays vertical and the forearm folds back under it.
 */
const DIP_TOP: Partial<SegmentBody> = {
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
};

const DIP_BOTTOM: Partial<SegmentBody> = {
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 180,
  rightForearm: 180,
};

const VALID_TRICEP_DIP = buildSegmentMovement(DIP_TOP, [
  { to: DIP_BOTTOM, durationMs: 900 },
  { to: DIP_BOTTOM, durationMs: 400 },
  { to: DIP_TOP, durationMs: 900 },
]);

/** A dip whose body leans forwards instead of staying upright. */
const LEANING_TRICEP_DIP = buildSegmentMovement(DIP_TOP, [
  { to: { ...DIP_BOTTOM, trunk: 60 }, durationMs: 900 },
  { to: { ...DIP_BOTTOM, trunk: 60 }, durationMs: 1_500 },
  { to: { ...DIP_TOP, trunk: 60 }, durationMs: 900 },
]);

/**
 * The inverted row.
 *
 * The body hangs under a table and the chest is pulled up to the edge. The
 * elbow is the measurement, so the upper arm stays vertical and the forearm
 * folds back towards the body.
 */
/**
 * The body hanging under a table, the arms straight up.
 *
 * The body lies horizontally with the head to the left and the hands grip
 * the table above it, so the upper arm points up.
 */
const ROW_HANGING: Partial<SegmentBody> = {
  trunk: 180,
  leftThigh: 0,
  rightThigh: 0,
  leftShin: 0,
  rightShin: 0,
  leftUpperArm: 90,
  rightUpperArm: 90,
  leftForearm: 90,
  rightForearm: 90,
};

/** The chest pulled up to the edge of the table: the forearm folds back. */
const ROW_PULLED: Partial<SegmentBody> = {
  trunk: 180,
  leftThigh: 0,
  rightThigh: 0,
  leftShin: 0,
  rightShin: 0,
  leftUpperArm: 90,
  rightUpperArm: 90,
  leftForearm: 180,
  rightForearm: 180,
};

const VALID_INVERTED_ROW = buildSegmentMovement(ROW_HANGING, [
  { to: ROW_PULLED, durationMs: 900 },
  { to: ROW_PULLED, durationMs: 400 },
  { to: ROW_HANGING, durationMs: 900 },
]);

/** A row where one arm pulls harder than the other. */
const UNEVEN_INVERTED_ROW = buildSegmentMovement(ROW_HANGING, [
  { to: { ...ROW_PULLED, rightForearm: 150 }, durationMs: 900 },
  { to: { ...ROW_PULLED, rightForearm: 150 }, durationMs: 1_500 },
  { to: ROW_HANGING, durationMs: 900 },
]);

/**
 * The single-leg glute bridge.
 *
 * Lying on the back, one leg extended on the floor: the hips rise until the
 * body is straight from the shoulders to the raised knee. The extended leg
 * is the one that stays flat, so its hip angle opens little.
 */
const SINGLE_LEG_START: Partial<SegmentBody> = {
  trunk: 180,
  leftThigh: 50,
  rightThigh: 0,
  leftShin: 290,
  rightShin: 350,
  leftUpperArm: 0,
  rightUpperArm: 0,
  leftForearm: 0,
  rightForearm: 0,
};

const SINGLE_LEG_TOP: Partial<SegmentBody> = {
  trunk: 195,
  leftThigh: 20,
  rightThigh: 0,
  leftShin: 290,
  rightShin: 350,
};

const VALID_SINGLE_LEG_GLUTE_BRIDGE = buildSegmentMovement(SINGLE_LEG_START, [
  { to: SINGLE_LEG_TOP, durationMs: 900 },
  { to: SINGLE_LEG_TOP, durationMs: 600 },
  { to: SINGLE_LEG_START, durationMs: 900 },
]);

/** A single-leg bridge whose hips are not level. */
const UNEVEN_SINGLE_LEG_GLUTE_BRIDGE = buildSegmentMovement(SINGLE_LEG_START, [
  { to: { ...SINGLE_LEG_TOP, trunk: 210 }, durationMs: 900 },
  { to: { ...SINGLE_LEG_TOP, trunk: 210 }, durationMs: 2_500 },
  { to: SINGLE_LEG_START, durationMs: 900 },
]);

/**
 * The farmer carry.
 *
 * The user walks carrying a weight in each hand. The trunk stays upright, so
 * the measurement of the hold never leaves its reference.
 */
/**
 * The user bending down to pick the weights up.
 *
 * The carry is a hold, so the tracker is armed only when the body is
 * _outside_ of the hold. The user bends down, stands up, walks, and bends
 * down again: the hold is the walk between the two bends.
 */
const CARRY_BENT_DOWN: Partial<SegmentBody> = {
  trunk: 55,
  leftUpperArm: 300,
  rightUpperArm: 300,
  leftForearm: 300,
  rightForearm: 300,
};

/** The user standing up, holding the weights at their sides. */
const CARRY_STANDING: Partial<SegmentBody> = {
  trunk: 90,
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
};

/**
 * The user standing up, but leaning forwards while they walk.
 *
 * The lean is inside the tolerance of the hold: a body that leans so much
 * that the hold never starts is a body the coach never sees.
 */
const CARRY_LEANING: Partial<SegmentBody> = {
  trunk: 82,
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
};

const VALID_FARMER_CARRY = buildSegmentMovement(CARRY_BENT_DOWN, [
  { to: CARRY_STANDING, durationMs: 800 },
  { to: CARRY_STANDING, durationMs: 6_000 },
  { to: CARRY_BENT_DOWN, durationMs: 800 },
]);

/** A farmer carry whose body leans forwards while walking. */
const LEANING_FARMER_CARRY = buildSegmentMovement(CARRY_BENT_DOWN, [
  { to: CARRY_LEANING, durationMs: 800 },
  { to: CARRY_LEANING, durationMs: 6_000 },
  { to: CARRY_BENT_DOWN, durationMs: 800 },
]);

/**
 * The torso twist.
 *
 * Standing with the hands in front of the chest, the trunk turns from one
 * side to the other. The shoulders turn with the trunk, so the width of the
 * shoulders shrinks while the hips stay in place.
 */
const TWIST_CENTRE: Partial<SegmentBody> = {
  halfWidth: 0.06,
  trunkTwist: 0,
  leftUpperArm: 90,
  rightUpperArm: 90,
  leftForearm: 0,
  rightForearm: 0,
};

const TWIST_TURNED: Partial<SegmentBody> = {
  halfWidth: 0.06,
  trunkTwist: 45,
  leftUpperArm: 90,
  rightUpperArm: 90,
  leftForearm: 0,
  rightForearm: 0,
};

const VALID_TORSO_TWIST = buildSegmentMovement(TWIST_CENTRE, [
  { to: TWIST_TURNED, durationMs: 700 },
  { to: TWIST_TURNED, durationMs: 400 },
  { to: TWIST_CENTRE, durationMs: 700 },
]);

/**
 * The jumping jack.
 *
 * A fast movement: the arms open above the head and the legs open at the
 * same time. The cadence is fast, so the tempo feedback is off.
 */
const JACK_CLOSED: Partial<SegmentBody> = {
  halfWidth: 0.06,
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
  leftThigh: 275,
  rightThigh: 265,
  leftShin: 265,
  rightShin: 275,
};

const JACK_OPEN: Partial<SegmentBody> = {
  halfWidth: 0.06,
  leftUpperArm: 165,
  rightUpperArm: 375,
  leftForearm: 165,
  rightForearm: 375,
  leftThigh: 300,
  rightThigh: 240,
  leftShin: 285,
  rightShin: 255,
};

const VALID_JUMPING_JACK = buildSegmentMovement(JACK_CLOSED, [
  { to: JACK_OPEN, durationMs: 260 },
  { to: JACK_OPEN, durationMs: 120 },
  { to: JACK_CLOSED, durationMs: 260 },
]);

/** A jumping jack whose arms do not open equally. */
const UNEVEN_JUMPING_JACK = buildSegmentMovement(JACK_CLOSED, [
  { to: { ...JACK_OPEN, rightUpperArm: 355, rightForearm: 355 }, durationMs: 260 },
  { to: { ...JACK_OPEN, rightUpperArm: 355, rightForearm: 355 }, durationMs: 900 },
  { to: JACK_CLOSED, durationMs: 260 },
]);

/**
 * The high knees.
 *
 * The knees lift to the waist in turn, so the knee angle of the lifted leg
 * closes while the other one stays straight.
 */
const HIGH_KNEES_START: Partial<SegmentBody> = {
  leftThigh: 270,
  rightThigh: 270,
  leftShin: 270,
  rightShin: 270,
  leftUpperArm: 260,
  rightUpperArm: 280,
  leftForearm: 260,
  rightForearm: 280,
};

const HIGH_KNEES_TOP: Partial<SegmentBody> = {
  leftThigh: 290,
  rightThigh: 250,
  leftShin: 250,
  rightShin: 290,
  leftUpperArm: 260,
  rightUpperArm: 280,
  leftForearm: 260,
  rightForearm: 280,
};

const VALID_HIGH_KNEES = buildSegmentMovement(HIGH_KNEES_START, [
  { to: HIGH_KNEES_TOP, durationMs: 260 },
  { to: HIGH_KNEES_TOP, durationMs: 120 },
  { to: HIGH_KNEES_START, durationMs: 260 },
]);

/** High knees whose body leans backwards. */
const LEANING_HIGH_KNEES = buildSegmentMovement(
  { ...HIGH_KNEES_START, trunk: 115 },
  [
    { to: { ...HIGH_KNEES_TOP, trunk: 115 }, durationMs: 260 },
    { to: { ...HIGH_KNEES_TOP, trunk: 115 }, durationMs: 900 },
    { to: { ...HIGH_KNEES_START, trunk: 115 }, durationMs: 260 },
  ],
);

/**
 * The plank shoulder tap.
 *
 * A plank on the hands: one arm folds and crosses the body to tap the
 * opposite shoulder, then it returns. The folded arm is the one with the
 * smaller shoulder angle.
 */
const TAP_PLANK: Partial<SegmentBody> = {
  trunk: 170,
  leftThigh: 350,
  rightThigh: 350,
  leftShin: 350,
  rightShin: 350,
  leftUpperArm: 270,
  rightUpperArm: 270,
  leftForearm: 270,
  rightForearm: 270,
};

/** The left arm folded across the body, tapping the right shoulder. */
const TAP_LEFT_UP: Partial<SegmentBody> = {
  ...TAP_PLANK,
  leftUpperArm: 200,
  leftForearm: 340,
};

const VALID_PLANK_SHOULDER_TAP = buildSegmentMovement(TAP_PLANK, [
  { to: TAP_LEFT_UP, durationMs: 600 },
  { to: TAP_LEFT_UP, durationMs: 300 },
  { to: TAP_PLANK, durationMs: 600 },
]);

/** A shoulder tap whose hips sag while the arm is up. */
const SAGGING_PLANK_SHOULDER_TAP = buildSegmentMovement(TAP_PLANK, [
  { to: { ...TAP_LEFT_UP, trunk: 172, leftThigh: 368, rightThigh: 368, leftShin: 368, rightShin: 368 }, durationMs: 600 },
  { to: { ...TAP_LEFT_UP, trunk: 172, leftThigh: 368, rightThigh: 368, leftShin: 368, rightShin: 368 }, durationMs: 1_500 },
  { to: TAP_PLANK, durationMs: 600 },
]);

/** Every fixture of the package, keyed by its name. */
export const POSE_FIXTURES = {
  lying_down: LYING_DOWN,
  valid_plank: VALID_PLANK,
  sagging_plank: SAGGING_PLANK,
  standing_still: STANDING_STILL,
  standing_elbow_bends: STANDING_ELBOW_BENDS,
  valid_push_up: VALID_PUSH_UP,
  sagging_push_up: SAGGING_PUSH_UP,
  valid_glute_bridge: VALID_GLUTE_BRIDGE,
  uneven_glute_bridge: UNEVEN_GLUTE_BRIDGE,
  valid_hip_hinge: VALID_HIP_HINGE,
  squatting_hip_hinge: SQUATTING_HIP_HINGE,
  valid_calf_raise: VALID_CALF_RAISE,
  uneven_calf_raise: UNEVEN_CALF_RAISE,
  bent_knees_calf_raise: BENT_KNEES_CALF_RAISE,
  valid_wall_sit: VALID_WALL_SIT,
  high_wall_sit: HIGH_WALL_SIT,
  leaning_wall_sit: LEANING_WALL_SIT,
  valid_sit_up: VALID_SIT_UP,
  straight_legs_sit_up: STRAIGHT_LEGS_SIT_UP,
  valid_superman: VALID_SUPERMAN,
  high_superman: HIGH_SUPERMAN,
  valid_knee_push_up: VALID_KNEE_PUSH_UP,
  bent_hips_knee_push_up: BENT_HIPS_KNEE_PUSH_UP,
  valid_lateral_raise: VALID_LATERAL_RAISE,
  uneven_lateral_raise: UNEVEN_LATERAL_RAISE,
  high_lateral_raise: HIGH_LATERAL_RAISE,
  valid_squat: VALID_SQUAT,
  shallow_squat: SHALLOW_SQUAT,
  fast_squat: FAST_SQUAT,
  knee_alignment_squat: KNEE_ALIGNMENT_SQUAT,
  leaning_squat: LEANING_SQUAT,
  partial_visibility: PARTIAL_VISIBILITY,
  leaving_the_frame: LEAVING_THE_FRAME,
  movement_before_the_first_rep: MOVEMENT_BEFORE_THE_FIRST_REP,
  pause_at_the_bottom: PAUSE_AT_THE_BOTTOM,
  repeated_noisy_threshold: REPEATED_NOISY_THRESHOLD,
  valid_tricep_dip: VALID_TRICEP_DIP,
  leaning_tricep_dip: LEANING_TRICEP_DIP,
  valid_inverted_row: VALID_INVERTED_ROW,
  uneven_inverted_row: UNEVEN_INVERTED_ROW,
  valid_single_leg_glute_bridge: VALID_SINGLE_LEG_GLUTE_BRIDGE,
  uneven_single_leg_glute_bridge: UNEVEN_SINGLE_LEG_GLUTE_BRIDGE,
  valid_farmer_carry: VALID_FARMER_CARRY,
  leaning_farmer_carry: LEANING_FARMER_CARRY,
  valid_torso_twist: VALID_TORSO_TWIST,
  valid_jumping_jack: VALID_JUMPING_JACK,
  uneven_jumping_jack: UNEVEN_JUMPING_JACK,
  valid_high_knees: VALID_HIGH_KNEES,
  leaning_high_knees: LEANING_HIGH_KNEES,
  valid_plank_shoulder_tap: VALID_PLANK_SHOULDER_TAP,
  sagging_plank_shoulder_tap: SAGGING_PLANK_SHOULDER_TAP,
} as const;

/** The name of every fixture. */
export type PoseFixtureName = keyof typeof POSE_FIXTURES;

/**
 * Replay a fixture through a callback.
 *
 * The callback receives the frame and its timestamp, so a test can drive the
 * tracker with the exact timestamps the fixture was built for.
 */
export function replayFixture(
  name: PoseFixtureName,
  onFrame: (landmarks: PoseLandmark[], timestampMs: number) => void,
  frameIntervalMs = FIXTURE_FRAME_INTERVAL_MS,
): void {
  const frames = POSE_FIXTURES[name];

  frames.forEach((landmarks, index) => {
    onFrame(landmarks, index * frameIntervalMs);
  });
}
