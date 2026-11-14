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

/** Every fixture of the package, keyed by its name. */
export const POSE_FIXTURES = {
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
