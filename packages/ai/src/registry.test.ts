import { describe, expect, it } from "vitest";

import { createAiModelRegistry, findAiModel } from "./registry";
import type { AiModelDefinition } from "./types";

/**
 * A model of the registry.
 */
function model(overrides: Partial<AiModelDefinition> = {}): AiModelDefinition {
  return {
    id: "@cf/meta/llama-3.2-1b-instruct",
    tier: "CHEAP_TEXT",
    capabilities: ["TEXT", "JSON"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.027,
    outputCostPerMillion: 0.201,
    maxContext: 128_000,
    quality: "LOW",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
    ...overrides,
  };
}

describe("the model registry", () => {
  it("returns the models of a tier, ordered by their priority", () => {
    const registry = createAiModelRegistry({
      models: [
        model({ id: "second", priority: 2 }),
        model({ id: "first", priority: 1 }),
        model({ id: "other-tier", tier: "BALANCED_TEXT" }),
      ],
    });

    expect(registry.byTier("CHEAP_TEXT").map((entry) => entry.id)).toEqual([
      "first",
      "second",
    ]);
  });

  it("finds a model by its identifier", () => {
    const registry = createAiModelRegistry({ models: [model()] });

    expect(
      findAiModel(registry, "@cf/meta/llama-3.2-1b-instruct"),
    ).not.toBeNull();
  });

  it("finds nothing for an unknown identifier", () => {
    const registry = createAiModelRegistry({ models: [model()] });

    expect(findAiModel(registry, "unknown")).toBeNull();
  });

  it("keeps the disabled models in the registry", () => {
    const registry = createAiModelRegistry({
      models: [model({ enabled: false })],
    });

    expect(registry.all).toHaveLength(1);
  });
});