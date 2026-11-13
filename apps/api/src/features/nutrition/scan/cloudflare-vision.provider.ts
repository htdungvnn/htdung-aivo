import { z } from "zod";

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
 * The adapter owns everything that is specific to the provider: the model
 * identifiers, the prompt and the shape of the request. The domain only sees
 * the `NutritionVisionProvider` interface, so a different model can be used
 * without touching the business logic.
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
 */
const VISION_PROMPT = [
  "You identify the food on a plate in a photo.",
  "List every food you can see, with the name in Vietnamese and in English, and the estimated weight in grams.",
  "If you are unsure about a food, still list it but give it a low confidence.",
  "Do not output calories, protein, fat or any other nutrition value.",
  "Answer with JSON only, matching the requested schema.",
].join(" ");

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
 * The shape of the answer of the Workers AI text generation endpoint.
 */
const aiResponseSchema = z.object({
  response: z.string().optional(),
  result: z
    .union([
      z.string(),
      z.object({
        response: z.string().optional(),
      }),
    ])
    .optional(),
});

/**
 * Read the JSON answer out of a Workers AI response.
 *
 * Depending on the model, the answer comes back either as a string or as an
 * object with a `response` field.
 */
function readAnswer(payload: unknown): string {
  const parsed = aiResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error("The AI answer could not be read.");
  }

  const value = parsed.data;
  if (typeof value.result === "string") {
    return value.result;
  }
  if (value.result && typeof value.result.response === "string") {
    return value.result.response;
  }
  if (typeof value.response === "string") {
    return value.response;
  }
  throw new Error("The AI answer did not contain any content.");
}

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
    private readonly ai: Ai,
    private readonly config: NutritionAIConfig,
  ) {}

  get lastModel(): string | null {
    return this.model;
  }

  /**
   * Identify the foods in a photo.
   *
   * The fast model is tried first. When it is not confident enough, the
   * standard model is used. When the standard model fails, the fallback model
   * is used. The cheapest model that produces a usable answer wins.
   */
  async analyzeFoodImage(image: FoodImage): Promise<FoodVisionResult> {
    const models = [
      this.config.visionFastModel,
      this.config.visionStandardModel,
      this.config.visionFallbackModel,
    ].filter((model): model is string => model !== null && model.length > 0);

    let lastError: unknown = null;

    for (const [index, model] of models.entries()) {
      try {
        const result = await this.runModel(model, image);
        const confident =
          result.mealConfidence >= this.config.visionConfidenceThreshold &&
          result.foods.length > 0;

        // The fast model is only accepted when it is confident enough.
        // A later model always wins, even when it is less confident, because
        // it is the stronger model.
        if (confident || index > 0) {
          this.model = model;
          return result;
        }
        lastError = new Error("The AI answer was not confident enough.");
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("The AI provider could not analyse the image.");
  }

  /**
   * Run a single model and parse its answer.
   */
  private async runModel(
    model: string,
    image: FoodImage,
  ): Promise<FoodVisionResult> {
    const payload = await this.ai.run(model, {
      messages: [
        { role: "system", content: VISION_PROMPT },
        {
          role: "user",
          content: "What food is on this plate? Answer with JSON only.",
        },
      ],
      image: image.imageBase64,
      response_format: {
        type: "json_schema",
        json_schema: VISION_JSON_SCHEMA,
      },
    } as unknown as Record<string, unknown>);

    return parseVisionAnswer(readAnswer(payload));
  }
}
