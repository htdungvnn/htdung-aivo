import { describe, expect, it } from "vitest";

import { resolveNutritionConfig } from "../nutrition.config";
import {
  CloudflareNutritionVisionProvider,
  parseVisionAnswer,
} from "./cloudflare-vision.provider";

const IMAGE = "data:image/jpeg;base64,QUJD";

const validAnswer = JSON.stringify({
  foods: [
    {
      name: "steamed rice",
      localName: "Cơm trắng",
      estimatedAmount: { value: 180, unit: "GRAM" },
      confidence: 0.9,
    },
  ],
  mealConfidence: 0.88,
});

/**
 * A fake Workers AI binding that records the calls and answers with a script.
 */
function createAiBinding(script: (model: string) => unknown) {
  const calls: string[] = [];
  const ai = {
    async run(model: string) {
      calls.push(model);
      return script(model);
    },
  };
  return { ai: ai as unknown as Ai, calls };
}

function createProvider(script: (model: string) => unknown, overrides = {}) {
  const { ai, calls } = createAiBinding(script);
  const config = {
    ...resolveNutritionConfig({}),
    ...overrides,
  };
  const provider = new CloudflareNutritionVisionProvider(ai, config);
  return { provider, calls };
}

describe("parseVisionAnswer", () => {
  it("parses a valid answer", () => {
    const result = parseVisionAnswer(validAnswer);

    expect(result.foods).toHaveLength(1);
    expect(result.foods[0]).toEqual({
      name: "steamed rice",
      localName: "Cơm trắng",
      estimatedAmount: { value: 180, unit: "GRAM" },
      confidence: 0.9,
    });
    expect(result.mealConfidence).toBe(0.88);
  });

  it("rejects an answer that is not JSON", () => {
    expect(() => parseVisionAnswer("I can see some rice.")).toThrow();
  });

  it("rejects an answer that does not match the schema", () => {
    expect(() =>
      parseVisionAnswer(JSON.stringify({ foods: [{ name: "rice" }] })),
    ).toThrow();
  });

  it("rejects a confidence outside the valid range", () => {
    expect(() =>
      parseVisionAnswer(
        JSON.stringify({
          foods: [
            {
              name: "rice",
              localName: null,
              estimatedAmount: { value: 100, unit: "GRAM" },
              confidence: 4,
            },
          ],
          mealConfidence: 0.5,
        }),
      ),
    ).toThrow();
  });
});

describe("CloudflareNutritionVisionProvider", () => {
  it("uses the fast model first", async () => {
    const { provider, calls } = createProvider(() => ({
      response: validAnswer,
    }));

    await provider.analyzeFoodImage({
      imageBase64: IMAGE,
      mediaType: "image/jpeg",
    });

    expect(calls).toEqual(["@cf/meta/llama-3.2-11b-vision-instruct"]);
    expect(provider.lastModel).toBe("@cf/meta/llama-3.2-11b-vision-instruct");
  });

  it("falls back to the standard model when the fast model is not confident", async () => {
    const lowConfidence = JSON.stringify({
      foods: [
        {
          name: "rice",
          localName: "Cơm trắng",
          estimatedAmount: { value: 180, unit: "GRAM" },
          confidence: 0.3,
        },
      ],
      mealConfidence: 0.3,
    });
    const { provider, calls } = createProvider((model) =>
      model === "@cf/meta/llama-3.2-11b-vision-instruct"
        ? { response: lowConfidence }
        : { response: validAnswer },
    );

    await provider.analyzeFoodImage({
      imageBase64: IMAGE,
      mediaType: "image/jpeg",
    });

    expect(calls).toEqual([
      "@cf/meta/llama-3.2-11b-vision-instruct",
      "@cf/zai-org/glm-5.3-flash",
    ]);
    expect(provider.lastModel).toBe("@cf/zai-org/glm-5.3-flash");
  });

  it("uses the fallback model when the standard model fails", async () => {
    const lowConfidence = JSON.stringify({
      foods: [
        {
          name: "rice",
          localName: "Cơm trắng",
          estimatedAmount: { value: 180, unit: "GRAM" },
          confidence: 0.3,
        },
      ],
      mealConfidence: 0.3,
    });
    const { provider, calls } = createProvider(
      (model) => {
        if (model === "@cf/meta/llama-3.2-11b-vision-instruct") {
          return { response: lowConfidence };
        }
        if (model === "@cf/zai-org/glm-5.3-flash") {
          throw new Error("model unavailable");
        }
        return { response: validAnswer };
      },
      { visionFallbackModel: "@cf/meta/llama-4-scout-17b-16e-instruct" },
    );

    await provider.analyzeFoodImage({
      imageBase64: IMAGE,
      mediaType: "image/jpeg",
    });

    expect(calls).toEqual([
      "@cf/meta/llama-3.2-11b-vision-instruct",
      "@cf/zai-org/glm-5.3-flash",
      "@cf/meta/llama-4-scout-17b-16e-instruct",
    ]);
    expect(provider.lastModel).toBe("@cf/meta/llama-4-scout-17b-16e-instruct");
  });

  it("throws when every model fails", async () => {
    const { provider } = createProvider(() => {
      throw new Error("model unavailable");
    });

    await expect(
      provider.analyzeFoodImage({
        imageBase64: IMAGE,
        mediaType: "image/jpeg",
      }),
    ).rejects.toThrow();
  });

  it("reads an answer that comes back as a plain result string", async () => {
    const { provider } = createProvider(() => ({ result: validAnswer }));

    const result = await provider.analyzeFoodImage({
      imageBase64: IMAGE,
      mediaType: "image/jpeg",
    });

    expect(result.foods).toHaveLength(1);
  });

  it("sends the image and the structured output schema to the model", async () => {
    const received: Record<string, unknown>[] = [];
    const ai = {
      async run(_model: string, payload: Record<string, unknown>) {
        received.push(payload);
        return { response: validAnswer };
      },
    };
    const provider = new CloudflareNutritionVisionProvider(
      ai as unknown as Ai,
      resolveNutritionConfig({}),
    );

    await provider.analyzeFoodImage({
      imageBase64: IMAGE,
      mediaType: "image/jpeg",
    });

    expect(received[0]!["image"]).toBe(IMAGE);
    expect(received[0]!["response_format"]).toMatchObject({
      type: "json_schema",
    });
  });
});
