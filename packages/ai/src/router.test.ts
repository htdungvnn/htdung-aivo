import { describe, expect, it } from "vitest";

import { createAiModelRegistry } from "./registry";
import { candidateTiers, selectAiCandidates, tierForComplexity } from "./router";
import type { AiModelDefinition, AiRouteRequest } from "./types";

/**
 * A model of the registry.
 */
function model(overrides: Partial<AiModelDefinition> = {}): AiModelDefinition {
  return {
    id: "cheap",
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

/**
 * A request of the router.
 */
function request(overrides: Partial<AiRouteRequest> = {}): AiRouteRequest {
  return {
    feature: "ANALYTICS",
    task: "INSIGHT_EXPLANATION",
    complexity: "LOW",
    capabilities: ["TEXT", "JSON"],
    latency: "NORMAL",
    quality: "LOW",
    tier: "CHEAP_TEXT",
    ...overrides,
  };
}

describe("tierForComplexity", () => {
  it("keeps a simple task on its own tier", () => {
    expect(tierForComplexity("CHEAP_TEXT", "LOW")).toBe("CHEAP_TEXT");
  });

  it("moves a medium task up to the balanced text", () => {
    expect(tierForComplexity("CHEAP_TEXT", "MEDIUM")).toBe("BALANCED_TEXT");
  });

  it("moves a hard task up to the strong reasoning", () => {
    expect(tierForComplexity("CHEAP_TEXT", "HIGH")).toBe("STRONG_REASONING");
  });

  it("never moves a specialized tier", () => {
    expect(tierForComplexity("VISION", "HIGH")).toBe("VISION");
    expect(tierForComplexity("EMBEDDING", "MEDIUM")).toBe("EMBEDDING");
    expect(tierForComplexity("SAFETY", "HIGH")).toBe("SAFETY");
  });
});

describe("candidateTiers", () => {
  it("lets a cheap request climb the ladder", () => {
    expect(candidateTiers("CHEAP_TEXT")).toEqual([
      "CHEAP_TEXT",
      "BALANCED_TEXT",
      "STRONG_REASONING",
    ]);
  });

  it("keeps a strong request on its own tier", () => {
    expect(candidateTiers("STRONG_REASONING")).toEqual(["STRONG_REASONING"]);
  });

  it("never lets a specialized tier climb", () => {
    expect(candidateTiers("VISION")).toEqual(["VISION"]);
  });
});

describe("selectAiCandidates", () => {
  it("keeps only the models that satisfy the capabilities", () => {
    const registry = createAiModelRegistry({
      models: [
        model({ id: "text-only" }),
        model({
          id: "vision",
          tier: "VISION",
          capabilities: ["TEXT", "VISION"],
          inputModalities: ["TEXT", "IMAGE"],
        }),
      ],
    });

    const candidates = selectAiCandidates(
      request({ capabilities: ["VISION", "JSON"] }),
      registry,
      ["VISION"],
      100,
      100,
    );

    expect(candidates.map((candidate) => candidate.model.id)).toEqual([
      "vision",
    ]);
  });

  it("removes a model that cannot hold the context", () => {
    const registry = createAiModelRegistry({
      models: [model({ maxContext: 1000 })],
    });

    const candidates = selectAiCandidates(
      request(),
      registry,
      ["CHEAP_TEXT"],
      5000,
      100,
    );

    expect(candidates).toHaveLength(0);
  });

  it("removes a model that does not reach the quality", () => {
    const registry = createAiModelRegistry({
      models: [model({ quality: "LOW" })],
    });

    const candidates = selectAiCandidates(
      request({ quality: "HIGH" }),
      registry,
      ["CHEAP_TEXT"],
      100,
      100,
    );

    expect(candidates).toHaveLength(0);
  });

  it("removes a disabled model", () => {
    const registry = createAiModelRegistry({
      models: [model({ enabled: false })],
    });

    const candidates = selectAiCandidates(
      request(),
      registry,
      ["CHEAP_TEXT"],
      100,
      100,
    );

    expect(candidates).toHaveLength(0);
  });

  it("ranks the candidates from the cheapest to the most expensive", () => {
    const registry = createAiModelRegistry({
      models: [
        model({ id: "expensive", priority: 1, outputCostPerMillion: 1 }),
        model({ id: "cheap", priority: 2, outputCostPerMillion: 0.1 }),
      ],
    });

    const candidates = selectAiCandidates(
      request(),
      registry,
      ["CHEAP_TEXT"],
      100,
      100,
    );

    expect(candidates.map((candidate) => candidate.model.id)).toEqual([
      "cheap",
      "expensive",
    ]);
  });

  it("breaks the tie of the price with the priority", () => {
    const registry = createAiModelRegistry({
      models: [
        model({ id: "second", priority: 2 }),
        model({ id: "first", priority: 1 }),
      ],
    });

    const candidates = selectAiCandidates(
      request(),
      registry,
      ["CHEAP_TEXT"],
      100,
      100,
    );

    expect(candidates.map((candidate) => candidate.model.id)).toEqual([
      "first",
      "second",
    ]);
  });

  it("removes a model that is above the budget of the request", () => {
    const registry = createAiModelRegistry({
      models: [model({ outputCostPerMillion: 1000 })],
    });

    const candidates = selectAiCandidates(
      request({ maxCost: 0.0001 }),
      registry,
      ["CHEAP_TEXT"],
      1000,
      1000,
    );

    expect(candidates).toHaveLength(0);
  });

  it("removes a model that cannot answer in realtime", () => {
    const registry = createAiModelRegistry({
      models: [model({ latency: "NORMAL" })],
    });

    const candidates = selectAiCandidates(
      request({ latency: "REALTIME" }),
      registry,
      ["CHEAP_TEXT"],
      100,
      100,
    );

    expect(candidates).toHaveLength(0);
  });

  it("estimates the cost of a candidate", () => {
    const registry = createAiModelRegistry({
      models: [
        model({
          inputCostPerMillion: 1,
          outputCostPerMillion: 1,
          maxContext: 10_000_000,
        }),
      ],
    });

    const candidates = selectAiCandidates(
      request(),
      registry,
      ["CHEAP_TEXT"],
      1_000_000,
      1_000_000,
    );

    expect(candidates[0]?.estimatedCost).toBeCloseTo(2, 6);
  });

  it("refuses a model whose context is too small for the request", () => {
    const registry = createAiModelRegistry({
      models: [model({ maxContext: 128_000 })],
    });

    const candidates = selectAiCandidates(
      request(),
      registry,
      ["CHEAP_TEXT"],
      1_000_000,
      1_000_000,
    );

    expect(candidates).toHaveLength(0);
  });
});