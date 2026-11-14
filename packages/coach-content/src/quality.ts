/**
 * The movement quality score.
 *
 * The score summarizes how well the user performed the movements of a
 * session. It is a coaching metric, never a medical assessment.
 */

/** The inputs of the movement quality score. */
export type QualityInputs = {
  /** The share of the repetitions that met the completion rule. */
  validRepRatio: number;
  /**
   * The consistency of the range of motion.
   *
   * A value between 0 and 1: 1 means every repetition covered the same
   * range.
   */
  romConsistency: number;
  /** The consistency of the tempo, between 0 and 1. */
  tempoConsistency: number;
  /** The number of form issues that were detected. */
  formIssueCount: number;
  /** The number of repetitions that were performed. */
  totalReps: number;
};

/**
 * The weights of the score.
 *
 * The weights sum to one, so a perfect session scores 100. They are
 * calibration values, not constants of the domain.
 */
export const QUALITY_WEIGHTS = {
  validRepWeight: 0.4,
  romConsistencyWeight: 0.25,
  tempoConsistencyWeight: 0.2,
  formIssueWeight: 0.15,
} as const;

/**
 * Calculate the movement quality score, from 0 to 100.
 *
 * The score adds the valid repetitions, the consistency of the range of
 * motion, the consistency of the tempo and the share of the repetitions
 * without a form issue. A session without repetitions has no score: there is
 * nothing to score.
 */
export function calculateMovementQuality(
  inputs: QualityInputs,
): number | null {
  if (inputs.totalReps <= 0) {
    return null;
  }

  const validRepScore = Math.max(0, Math.min(1, inputs.validRepRatio));
  const romScore = Math.max(0, Math.min(1, inputs.romConsistency));
  const tempoScore = Math.max(0, Math.min(1, inputs.tempoConsistency));

  const issueRatio = Math.min(
    1,
    inputs.formIssueCount / Math.max(inputs.totalReps, 1),
  );

  const cleanScore = 1 - issueRatio;

  const score =
    (validRepScore * QUALITY_WEIGHTS.validRepWeight +
      romScore * QUALITY_WEIGHTS.romConsistencyWeight +
      tempoScore * QUALITY_WEIGHTS.tempoConsistencyWeight +
      cleanScore * QUALITY_WEIGHTS.formIssueWeight) *
    100;

  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * The consistency of a series of measurements.
 *
 * The consistency is 1 when every measurement is the same and it drops when
 * the measurements drift apart. A series with a single measurement is
 * perfectly consistent: there is nothing to compare it with.
 */
export function measureConsistency(values: number[]): number {
  if (values.length <= 1) {
    return 1;
  }

  const mean = values.reduce((total, value) => total + value, 0) / values.length;

  if (mean === 0) {
    return 1;
  }

  const variance =
    values.reduce((total, value) => total + (value - mean) ** 2, 0) /
    values.length;

  const deviation = Math.sqrt(variance);

  // A deviation of a third of the mean is already an inconsistent series.
  const consistency = 1 - deviation / (Math.abs(mean) / 3);

  return Math.max(0, Math.min(1, consistency));
}
