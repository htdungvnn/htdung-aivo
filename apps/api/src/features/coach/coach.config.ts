/**
 * The configuration of the coach feature.
 *
 * The thresholds live in the bindings of the Worker, never in the source
 * code: they can be tuned without touching the domain. The model
 * identifiers do not live here at all: they live in the model registry, and
 * the router resolves them from the tier of the task.
 */

/** The configuration of the coach feature. */
export type CoachConfig = {
  /**
   * The confidence a body state needs before it is presented without the
   * missing inputs listed.
   */
  confidenceThreshold: number;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: CoachConfig = {
  confidenceThreshold: 0.6,
};

/**
 * Read the coach configuration from the bindings of the Worker.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveCoachConfig(
  env: Record<string, unknown>,
): CoachConfig {
  const threshold = Number(env["COACH_CONFIDENCE_THRESHOLD"]);

  return {
    confidenceThreshold:
      Number.isFinite(threshold) && threshold > 0 && threshold <= 1
        ? threshold
        : DEFAULT_CONFIG.confidenceThreshold,
  };
}
