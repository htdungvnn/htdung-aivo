/**
 * The nutrition AI configuration, resolved from Worker bindings.
 *
 * The thresholds live in the bindings and never in the source code, so they
 * can be tuned without a change of the business logic. The model identifiers
 * do not live here at all: they live in the model registry, and the router
 * resolves them from the tier of the task.
 */
export type NutritionAIConfig = {
  /** The confidence below which the analysis needs a review. */
  visionConfidenceThreshold: number;
  /** The largest accepted image, in bytes. */
  maxImageBytes: number;
};

function readNumber(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Build the nutrition AI configuration from the Worker environment.
 */
export function resolveNutritionConfig(
  env: Record<string, unknown>,
): NutritionAIConfig {
  const vars = env as Record<string, string | undefined>;

  return {
    visionConfidenceThreshold: readNumber(
      vars["NUTRITION_VISION_CONFIDENCE_THRESHOLD"],
      0.75,
    ),
    maxImageBytes: readNumber(
      vars["NUTRITION_MAX_IMAGE_BYTES"],
      5 * 1024 * 1024,
    ),
  };
}
