import { describe, expect, it } from "vitest";

import { extractFeatures, LANDMARK, type PoseLandmark } from "./features";

const ALL = Array.from({ length: 33 }, (_, index) => index);

/** A pose with every landmark at the centre, then the given ones moved. */
function pose(points: Record<number, { x: number; y: number }>): PoseLandmark[] {
  const landmarks: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 1,
  }));

  for (const [index, point] of Object.entries(points)) {
    landmarks[Number(index)] = { ...point, visibility: 1 };
  }

  return landmarks;
}

function featuresOf(points: Record<number, { x: number; y: number }>) {
  const extraction = extractFeatures(pose(points), ALL, 0.5);

  if ("failure" in extraction) {
    throw new Error("The pose was expected to be reliable.");
  }

  return extraction.features;
}

/** A body lying on the floor, from the side. */
const LYING = {
  [LANDMARK.LEFT_SHOULDER]: { x: 0.3, y: 0.7 },
  [LANDMARK.RIGHT_SHOULDER]: { x: 0.3, y: 0.7 },
  [LANDMARK.LEFT_HIP]: { x: 0.5, y: 0.7 },
  [LANDMARK.RIGHT_HIP]: { x: 0.5, y: 0.7 },
  [LANDMARK.LEFT_KNEE]: { x: 0.66, y: 0.7 },
  [LANDMARK.RIGHT_KNEE]: { x: 0.66, y: 0.7 },
  [LANDMARK.LEFT_ANKLE]: { x: 0.82, y: 0.7 },
  [LANDMARK.RIGHT_ANKLE]: { x: 0.82, y: 0.7 },
  [LANDMARK.LEFT_HEEL]: { x: 0.81, y: 0.72 },
  [LANDMARK.RIGHT_HEEL]: { x: 0.81, y: 0.72 },
  [LANDMARK.LEFT_FOOT_INDEX]: { x: 0.86, y: 0.72 },
  [LANDMARK.RIGHT_FOOT_INDEX]: { x: 0.86, y: 0.72 },
};

describe("the features of the floor exercises", () => {
  it("reads a straight body as a hip angle of 180 degrees", () => {
    const features = featuresOf(LYING);

    expect(features.leftHipAngle).toBeCloseTo(180, 5);
    expect(features.rightHipAngle).toBeCloseTo(180, 5);
  });

  it("reads a body bent at the hips as a smaller hip angle", () => {
    const features = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_KNEE]: { x: 0.5, y: 0.54 },
    });

    expect(features.leftHipAngle).toBeCloseTo(90, 5);
    expect(features.rightHipAngle).toBeCloseTo(180, 5);
  });

  it("reads a body lying flat as a trunk elevation of 0", () => {
    expect(featuresOf(LYING).trunkElevation).toBeCloseTo(0, 5);
  });

  it("reads an upright trunk as a trunk elevation of 90, whichever side the head is", () => {
    const upright = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_SHOULDER]: { x: 0.5, y: 0.5 },
      [LANDMARK.RIGHT_SHOULDER]: { x: 0.5, y: 0.5 },
    });
    const raisedLeft = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_SHOULDER]: { x: 0.4, y: 0.6 },
      [LANDMARK.RIGHT_SHOULDER]: { x: 0.4, y: 0.6 },
    });
    const raisedRight = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_SHOULDER]: { x: 0.6, y: 0.6 },
      [LANDMARK.RIGHT_SHOULDER]: { x: 0.6, y: 0.6 },
    });

    expect(upright.trunkElevation).toBeCloseTo(90, 5);
    expect(raisedLeft.trunkElevation).toBeCloseTo(45, 5);
    expect(raisedRight.trunkElevation).toBeCloseTo(45, 5);
  });

  it("reads the legs of a body lying down as a leg elevation of 0", () => {
    expect(featuresOf(LYING).legElevation).toBeCloseTo(0, 5);
  });

  it("reads the legs of a standing body as a leg elevation of 90", () => {
    const standing = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_ANKLE]: { x: 0.5, y: 0.9 },
      [LANDMARK.RIGHT_ANKLE]: { x: 0.5, y: 0.9 },
    });

    expect(standing.legElevation).toBeCloseTo(90, 5);
  });

  it("reads a straight body as no deviation of the body line", () => {
    expect(featuresOf(LYING).bodyLineDeviation).toBeCloseTo(0, 5);
  });

  it("reads sagging hips as a positive deviation and raised hips as a negative one", () => {
    const sagging = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_HIP]: { x: 0.5, y: 0.74 },
      [LANDMARK.RIGHT_HIP]: { x: 0.5, y: 0.74 },
    });
    const piked = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_HIP]: { x: 0.5, y: 0.66 },
      [LANDMARK.RIGHT_HIP]: { x: 0.5, y: 0.66 },
    });

    expect(sagging.bodyLineDeviation).toBeGreaterThan(10);
    expect(piked.bodyLineDeviation).toBeLessThan(-10);
  });

  it("reads heels on the floor as no heel raise", () => {
    const features = featuresOf(LYING);

    expect(features.leftHeelRaise).toBeCloseTo(0, 5);
    expect(features.rightHeelRaise).toBeCloseTo(0, 5);
  });

  it("reads the height of the heel above the toes as a share of the shin", () => {
    const features = featuresOf({
      ...LYING,
      [LANDMARK.LEFT_HEEL]: { x: 0.81, y: 0.72 - 0.032 },
    });

    // The shin is 0.16 long, the heel rose by 0.032.
    expect(features.leftHeelRaise).toBeCloseTo(0.2, 5);
    expect(features.rightHeelRaise).toBeCloseTo(0, 5);
  });
});

/** A body standing, seen from the front. */
const STANDING_FRONT = {
  [LANDMARK.LEFT_SHOULDER]: { x: 0.42, y: 0.4 },
  [LANDMARK.RIGHT_SHOULDER]: { x: 0.58, y: 0.4 },
  [LANDMARK.LEFT_HIP]: { x: 0.45, y: 0.62 },
  [LANDMARK.RIGHT_HIP]: { x: 0.55, y: 0.62 },
  [LANDMARK.LEFT_KNEE]: { x: 0.45, y: 0.78 },
  [LANDMARK.RIGHT_KNEE]: { x: 0.55, y: 0.78 },
  [LANDMARK.LEFT_ANKLE]: { x: 0.45, y: 0.94 },
  [LANDMARK.RIGHT_ANKLE]: { x: 0.55, y: 0.94 },
};

describe("the twist of the trunk", () => {
  it("reads a body seen from the front as no twist", () => {
    expect(featuresOf(STANDING_FRONT).trunkTwistAngle).toBeCloseTo(0, 5);
  });

  it("reads a turned trunk as a twist of the shoulders", () => {
    // The shoulders are half as wide, the hips keep their width.
    const features = featuresOf({
      ...STANDING_FRONT,
      [LANDMARK.LEFT_SHOULDER]: { x: 0.475, y: 0.4 },
      [LANDMARK.RIGHT_SHOULDER]: { x: 0.525, y: 0.4 },
    });

    expect(features.trunkTwistAngle).toBeCloseTo(60, 5);
  });

  it("reads a body seen from the side as no twist", () => {
    const features = featuresOf({
      ...STANDING_FRONT,
      [LANDMARK.LEFT_SHOULDER]: { x: 0.5, y: 0.4 },
      [LANDMARK.RIGHT_SHOULDER]: { x: 0.5, y: 0.4 },
    });

    expect(features.trunkTwistAngle).toBeCloseTo(0, 5);
  });
});
