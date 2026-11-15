import { describe, expect, it } from "vitest";
import { createAiModelRegistry } from "@aivo/ai";
import { candidateTiers, selectAiCandidates } from "@aivo/ai";
import type { AiModelDefinition, AiRouteRequest } from "@aivo/ai";

function model(over: Partial<AiModelDefinition>): AiModelDefinition {
  return {
    id: "x",
    tier: "CHEAP_TEXT",
    capabilities: ["TEXT", "JSON"],
    inputModalities: ["TEXT"],
    outputModalities: ["TEXT", "JSON"],
    inputCostPerMillion: 0.017,
    outputCostPerMillion: 0.112,
    maxContext: 131_000,
    quality: "NORMAL",
    latency: "NORMAL",
    enabled: true,
    priority: 0,
    ...over,
  };
}

describe("probe order", () => {
  it("orders candidates across tiers", () => {
    const registry = createAiModelRegistry({
      models: [
        model({ id: "cheap-tier-pricy", tier: "CHEAP_TEXT", inputCostPerMillion: 0.051, outputCostPerMillion: 0.335 }),
        model({ id: "balanced-tier-cheap", tier: "BALANCED_TEXT", inputCostPerMillion: 0.06, outputCostPerMillion: 0.4 }),
        model({ id: "cheap-tier-cheap", tier: "CHEAP_TEXT", inputCostPerMillion: 0.017, outputCostPerMillion: 0.112 }),
      ],
    });

    const req: AiRouteRequest = {
      feature: "COACH",
      task: "SIMPLE_ANSWER",
      complexity: "LOW",
      capabilities: ["TEXT", "JSON"],
      latency: "NORMAL",
      quality: "LOW",
      tier: "CHEAP_TEXT",
    };

    const cands = selectAiCandidates(req, registry, candidateTiers("CHEAP_TEXT"), 200, 512);
    console.log("ORDER:", cands.map((c) => `${c.model.tier}/${c.model.id}`));
  });
});
