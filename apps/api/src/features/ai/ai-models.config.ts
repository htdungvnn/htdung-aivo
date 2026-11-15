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
 */

/**
 * The models of AIVO, cheapest tier first.
 *
 * The order inside a tier is the order of the attempts: the cheapest model
 * that satisfies a request answers first, and the next one is only used when
 * the first one fails or answers something invalid.
 */
export const DEFAULT_AI_MODELS: AiModelDefinition[] = [
  {
    id: "@cf/meta/llama-3.2-1b-instruct",
    tier: "CHEAP_TEXT",
    capabilities: ["TEXT", "JSON"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.027,
    outputCostPerMillion: 0.201,
    maxContext: 128_000,
    quality: "LOW",
    latency: "REALTIME",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/meta/llama-3.2-3b-instruct",
    tier: "CHEAP_TEXT",
    capabilities: ["TEXT", "JSON"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.048,
    outputCostPerMillion: 0.358,
    maxContext: 128_000,
    quality: "NORMAL",
    latency: "NORMAL",
    enabled: true,
    priority: 1,
  },
  {
    id: "@cf/meta/llama-3.2-3b-instruct",
    tier: "BALANCED_TEXT",
    capabilities: ["TEXT", "JSON", "REASONING"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.048,
    outputCostPerMillion: 0.358,
    maxContext: 128_000,
    quality: "NORMAL",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/meta/llama-3.1-8b-instruct",
    tier: "BALANCED_TEXT",
    capabilities: ["TEXT", "JSON", "REASONING"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.11,
    outputCostPerMillion: 0.81,
    maxContext: 128_000,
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
    inputCostPerMillion: 0.59,
    outputCostPerMillion: 4.39,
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
    inputCostPerMillion: 0.00367,
    outputCostPerMillion: 0.027,
    maxContext: 128_000,
    quality: "NORMAL",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
  },
  {
    id: "@cf/zai-org/glm-5.3-flash",
    tier: "VISION",
    capabilities: ["TEXT", "VISION", "JSON"],
    inputModalities: ["TEXT", "IMAGE"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.14,
    outputCostPerMillion: 0.42,
    maxContext: 128_000,
    quality: "HIGH",
    latency: "NORMAL",
    enabled: true,
    priority: 1,
  },
  {
    id: "@cf/baai/bge-small-en-v1.5",
    tier: "EMBEDDING",
    capabilities: ["EMBEDDING"],
    inputModalities: ["TEXT"],
    outputModalities: ["VECTOR"],
    inputCostPerMillion: 0.008,
    outputCostPerMillion: 0,
    maxContext: 512,
    quality: "LOW",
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
    inputCostPerMillion: 0.1,
    outputCostPerMillion: 0.1,
    maxContext: 8_192,
    quality: "HIGH",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
  },
];