import { z } from "zod";

import { buildCompactPrompt } from "@aivo/ai";

import type { AiModelRouter } from "../../ai/ai.router";
import type { NutritionAIConfig } from "../nutrition.config";
import type {
  FoodImage,
  FoodVisionResult,
  NutritionVisionProvider,
  VisionFoodCandidate,
} from "./food-vision.provider";

/**
 * The Cloudflare Workers AI adapter of the nutrition vision provider.
 *
 * The adapter owns everything that is specific to the task: the prompt and
 * the shape of the request. The domain only sees the
 * `NutritionVisionProvider` interface, so a different model can be used
 * without touching the business logic.
 *
 * The adapter never names a model: it asks the router for the task
 * `NUTRITION.FOOD_IMAGE_RECOGNITION`, and the router resolves the cheapest
 * vision model that can answer it.
 */

/**
 * The schema of the model answer.
 *
 * The model output is never trusted as it is: it is parsed against this
 * schema, and an answer that does not fit is rejected instead of being
 * repaired by guesswork.
 */
const visionAnswerSchema = z.object({
  foods: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        localName: z.string().trim().min(1).max(120).nullable().default(null),
        estimatedAmount: z.object({
          value: z.number().positive().max(5000),
          unit: z.enum(["GRAM", "PIECE", "BOWL", "PLATE", "CUP"]),
        }),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(25),
  mealConfidence: z.number().min(0).max(1),
});

/**
 * The prompt of the vision model.
 *
 * The prompt asks only for what the model can see. It explicitly forbids the
 * model from producing nutrition values, because the nutrition values must
 * come from the curated library and never from a model's guess.
 *
 * The prompt is built by the shared prompt layer, so the vision model reads
 * the same rules as every other model of AIVO: it sees only what is in the
 * picture, it never invents a number it cannot read, and a food it is unsure
 * of is reported with a low confidence instead of a confident guess.
 */
const VISION_PROMPT = buildCompactPrompt({
  role: "food scanner",
  task: "Identify the food.",
  rules: [
    "List each food: name (English), localName (Vietnamese), estimated amount, confidence 0-1.",
    "A food you cannot read clearly gets a low confidence. Never give nutrition values.",
  ],
  facts: {},
  locale: "vi",
}).system;

/** The version of the prompt, recorded with the usage. */
export const VISION_PROMPT_VERSION = "food-vision-v2";

/**
 * The JSON schema the model must answer with.
 */
const VISION_JSON_SCHEMA = {
  type: "object",
  properties: {
    foods: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          localName: { type: ["string", "null"] },
          estimatedAmount: {
            type: "object",
            properties: {
              value: { type: "number" },
              unit: {
                type: "string",
                enum: ["GRAM", "PIECE", "BOWL", "PLATE", "CUP"],
              },
            },
            required: ["value", "unit"],
            additionalProperties: false,
          },
          confidence: { type: "number" },
        },
        required: ["name", "localName", "estimatedAmount", "confidence"],
        additionalProperties: false,
      },
    },
    mealConfidence: { type: "number" },
  },
  required: ["foods", "mealConfidence"],
  additionalProperties: false,
} as const;

/**
 * Parse the answer of the model into the domain shape.
 *
 * @throws When the answer does not match the schema.
 */
export function parseVisionAnswer(answer: string): FoodVisionResult {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(answer);
  } catch {
    throw new Error("The AI answer was not valid JSON.");
  }

  const parsed = visionAnswerSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error("The AI answer did not match the expected structure.");
  }

  const foods: VisionFoodCandidate[] = parsed.data.foods.map((food) => ({
    name: food.name,
    localName: food.localName ?? null,
    estimatedAmount: food.estimatedAmount,
    confidence: food.confidence,
  }));

  return { foods, mealConfidence: parsed.data.mealConfidence };
}

/**
 * The Cloudflare Workers AI backed vision provider.
 */
export class CloudflareNutritionVisionProvider implements NutritionVisionProvider {
  private model: string | null = null;

  constructor(
    private readonly router: AiModelRouter,
    private readonly config: NutritionAIConfig,
  ) {}

  get lastModel(): string | null {
    return this.model;
  }

  /**
   * Identify the foods in a photo.
   *
   * The router tries the cheapest vision model first and escalates to the
   * stronger one when the answer is not confident enough. The cheapest model
   * that produces a usable answer wins.
   */
  async analyzeFoodImage(
    image: FoodImage,
    userId?: string | null,
  ): Promise<FoodVisionResult> {
    const threshold = this.config.visionConfidenceThreshold;

    const result = await this.router.run<FoodVisionResult>({
      feature: "NUTRITION",
      task: "FOOD_IMAGE_RECOGNITION",
      complexity: "MEDIUM",
      capabilities: ["VISION", "JSON"],
      latency: "NORMAL",
      quality: "NORMAL",
      messages: [
        { role: "system", content: VISION_PROMPT },
        { role: "user", content: "Identify the food." },
      ],
      promptVersion: VISION_PROMPT_VERSION,
      userId: userId ?? null,
      image: {
        base64: image.imageBase64,
        mediaType: image.mediaType,
      },
      jsonSchema: VISION_JSON_SCHEMA,
      schema: visionAnswerSchema,
      accept: (answer) =>
        answer.mealConfidence >= threshold && answer.foods.length > 0,
      acceptDegraded: (answer) => answer.foods.length > 0,
    });

    if (result.model) {
      this.model = result.model;
    }

    if (!result.success || !result.data) {
      throw new Error("The AI provider could not analyse the image.");
    }

    return result.data;
  }
}
