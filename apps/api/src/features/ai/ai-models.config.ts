import type { AiModelDefinition } from "@aivo/ai";

/**
 * The models of AIVO.
 *
 * The identifiers and the prices live here, in one file, and nowhere else.
 * A feature never names a model: it names a tier, and the router resolves
 * the models of that tier. Replacing a model is therefore a change of this
 * file and of the bindings of the Worker, and never a change of a feature.
 *
 * The prices are the estimated prices of a million tokens. They are
 * estimates, they change over time, and they are refreshed from the catalog
 * of Cloudflare. They are never written into the logic of a feature.
 *
 * The sources of the prices are the pages of the catalog of Cloudflare:
 * `developers.cloudflare.com/workers-ai/models/<model>`.
 */

/**
 * The models of AIVO, from the cheapest tier to the strongest.
 *
 * The order inside a tier is the order of the attempts: the cheapest model
 * that satisfies a request answers first, and the next one is only used when
 * the first one fails or answers something invalid.
 *
 * The models of the deprecated Llama 3.2 family are not used: Cloudflare
 * deprecates them on the 20th of November 2026.
 */
export const DEFAULT_AI_MODELS: AiModelDefinition[] = [
  {
    id: "@cf/ibm-granite/granite-4.0-h-micro",
    tier: "CHEAP_TEXT",
    capabilities: ["TEXT", "JSON"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.017,
    outputCostPerMillion: 0.112,
    maxContext: 131_000,
    quality: "NORMAL",
    latency: "REALTIME",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/qwen/qwen3-30b-a3b-fp8",
    tier: "CHEAP_TEXT",
    capabilities: ["TEXT", "JSON", "REASONING"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.051,
    outputCostPerMillion: 0.335,
    maxContext: 32_000,
    quality: "NORMAL",
    latency: "NORMAL",
    enabled: true,
    priority: 1,
  },
  {
    id: "@cf/zai-org/glm-4.7-flash",
    tier: "BALANCED_TEXT",
    capabilities: ["TEXT", "JSON", "REASONING"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.06,
    outputCostPerMillion: 0.4,
    maxContext: 131_000,
    quality: "HIGH",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/google/gemma-4-26b-a4b-it",
    tier: "BALANCED_TEXT",
    capabilities: ["TEXT", "JSON", "REASONING"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.1,
    outputCostPerMillion: 0.3,
    maxContext: 256_000,
    quality: "HIGH",
    latency: "NORMAL",
    enabled: true,
    priority: 1,
  },
  {
    id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    tier: "STRONG_REASONING",
    capabilities: ["TEXT", "JSON", "REASONING"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.293,
    outputCostPerMillion: 2.253,
    maxContext: 24_000,
    quality: "HIGH",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/meta/llama-3.2-11b-vision-instruct",
    tier: "VISION",
    capabilities: ["TEXT", "VISION", "JSON"],
    inputModalities: ["TEXT", "IMAGE"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.049,
    outputCostPerMillion: 0.676,
    maxContext: 128_000,
    quality: "NORMAL",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/meta/llama-4-scout-17b-16e-instruct",
    tier: "VISION",
    capabilities: ["TEXT", "VISION", "JSON", "REASONING"],
    inputModalities: ["TEXT", "IMAGE"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.27,
    outputCostPerMillion: 0.85,
    maxContext: 131_000,
    quality: "HIGH",
    latency: "NORMAL",
    enabled: true,
    priority: 1,
  },
  {
    id: "@cf/baai/bge-m3",
    tier: "EMBEDDING",
    capabilities: ["EMBEDDING"],
    inputModalities: ["TEXT"],
    outputModalities: ["VECTOR"],
    inputCostPerMillion: 0.012,
    outputCostPerMillion: 0,
    maxContext: 8_192,
    quality: "HIGH",
    latency: "REALTIME",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/meta/llama-guard-3-8b",
    tier: "SAFETY",
    capabilities: ["TEXT", "SAFETY"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.484,
    outputCostPerMillion: 0.03,
    maxContext: 8_192,
    quality: "HIGH",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
  },
];