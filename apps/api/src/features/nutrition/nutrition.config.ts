/**
 * The nutrition AI configuration, resolved from Worker bindings.
 *
 * The model identifiers live in `wrangler.jsonc` as variables rather than in
 * the source code, so a model can be replaced without touching the domain and
 * without a rebuild of the business logic.
 */
export type NutritionAIConfig = {
  /** The cheapest model that is tried first. */
  visionFastModel: string;
  /** The model used when the fast model was not confident enough. */
  visionStandardModel: string;
  /** The model used when the standard model failed. */
  visionFallbackModel: string | null;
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

function readOptional(value: string | undefined): string | null {
  return value && value.length > 0 ? value : null;
}

/**
 * Build the nutrition AI configuration from the Worker environment.
 */
export function resolveNutritionConfig(
  env: Record<string, unknown>,
): NutritionAIConfig {
  const vars = env as Record<string, string | undefined>;

  return {
    visionFastModel:
      vars["NUTRITION_VISION_MODEL_FAST"] ??
      "@cf/meta/llama-3.2-11b-vision-instruct",
    visionStandardModel:
      vars["NUTRITION_VISION_MODEL_STANDARD"] ?? "@cf/zai-org/glm-5.3-flash",
    visionFallbackModel: readOptional(vars["NUTRITION_VISION_MODEL_FALLBACK"]),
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
