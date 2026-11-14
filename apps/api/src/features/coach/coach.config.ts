/**
 * The configuration of the coach feature.
 *
 * The identifiers of the models live in the bindings of the Worker, never in
 * the source code: a model can be replaced without touching the domain.
 */

/** The configuration of the coach feature. */
export type CoachConfig = {
  /** The model that writes the explanation of a session. */
  summaryModel: string;
  /** The model that personalizes a recommendation. */
  recommendationModel: string;
  /**
   * The confidence a body state needs before it is presented without the
   * missing inputs listed.
   */
  confidenceThreshold: number;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: CoachConfig = {
  summaryModel: "@cf/meta/llama-3.1-8b-instruct",
  recommendationModel: "@cf/meta/llama-3.1-8b-instruct",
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
  const text = (name: string, fallback: string): string => {
    const value = env[name];

    return typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : fallback;
  };

  const threshold = Number(env["COACH_CONFIDENCE_THRESHOLD"]);

  return {
    summaryModel: text("COACH_SUMMARY_MODEL", DEFAULT_CONFIG.summaryModel),
    recommendationModel: text(
      "COACH_RECOMMENDATION_MODEL",
      DEFAULT_CONFIG.recommendationModel,
    ),
    confidenceThreshold:
      Number.isFinite(threshold) && threshold > 0 && threshold <= 1
        ? threshold
        : DEFAULT_CONFIG.confidenceThreshold,
  };
}
