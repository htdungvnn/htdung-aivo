/**
 * The smoothing of the pose landmarks.
 *
 * The raw landmarks of a camera frame contain jitter. The state machine would
 * read that jitter as movement, so the landmarks are smoothed before they are
 * measured.
 *
 * The filter is an exponential moving average: it is cheap, it needs no
 * history and it is easy to reason about.
 */

/** The smoothing factor of the exponential moving average. */
export const DEFAULT_SMOOTHING_ALPHA = 0.3;

/** A smoother of a single scalar. */
export type Smoother = {
  /** Smooth a new value. */
  push(value: number): number;
  /** The last smoothed value. */
  readonly value: number | null;
  /** Forget the history. */
  reset(): void;
};

/**
 * Create a smoother of a scalar.
 *
 * The first value is taken as is: there is no history to blend it with, and
 * starting from a neutral value would make the first frames lag behind the
 * user.
 */
export function createSmoother(
  alpha: number = DEFAULT_SMOOTHING_ALPHA,
): Smoother {
  let previous: number | null = null;

  return {
    push(value: number): number {
      previous =
        previous === null ? value : alpha * value + (1 - alpha) * previous;
      return previous;
    },
    get value(): number | null {
      return previous;
    },
    reset(): void {
      previous = null;
    },
  };
}

/** A landmark of a pose. */
export type Landmark = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};

/** A smoother of a whole landmark. */
export type LandmarkSmoother = {
  push(landmark: Landmark): Landmark;
  reset(): void;
};

/**
 * Create a smoother of a landmark.
 *
 * Every coordinate is smoothed on its own, and the visibility is carried over
 * untouched: the visibility is a confidence, not a measurement.
 */
export function createLandmarkSmoother(
  alpha: number = DEFAULT_SMOOTHING_ALPHA,
): LandmarkSmoother {
  const x = createSmoother(alpha);
  const y = createSmoother(alpha);
  const z = createSmoother(alpha);

  return {
    push(landmark: Landmark): Landmark {
      return {
        x: x.push(landmark.x),
        y: y.push(landmark.y),
        ...(landmark.z === undefined ? {} : { z: z.push(landmark.z) }),
        ...(landmark.visibility === undefined
          ? {}
          : { visibility: landmark.visibility }),
      };
    },
    reset(): void {
      x.reset();
      y.reset();
      z.reset();
    },
  };
}
