import { describe, expect, it } from "vitest";

import { blendedCostPerMillion, estimateAiCost, estimateAiTokens } from "./cost";
import type { AiModelDefinition } from "./types";

const model: AiModelDefinition = {
  id: "@cf/meta/llama-3.2-1b-instruct",
  tier: "CHEAP_TEXT",
  capabilities: ["TEXT"],
  inputModalities: ["TEXT"],
  outputModalities: ["TEXT", "JSON"],
  inputCostPerMillion: 0.027,
  outputCostPerMillion: 0.201,
  maxContext: 128_000,
  quality: "LOW",
  latency: "NORMAL",
  enabled: true,
  priority: 0,
};

describe("estimateAiTokens", () => {
  it("counts about four characters per token", () => {
    expect(estimateAiTokens("abcd")).toBe(1);
    expect(estimateAiTokens("abcde")).toBe(2);
  });

  it("counts nothing for an empty text", () => {
    expect(estimateAiTokens("")).toBe(0);
  });
});

describe("estimateAiCost", () => {
  it("adds the cost of the input and of the output", () => {
    const cost = estimateAiCost(model, 1_000_000, 1_000_000);

    expect(cost).toBeCloseTo(0.228, 6);
  });

  it("costs nothing without tokens", () => {
    expect(estimateAiCost(model, 0, 0)).toBe(0);
  });
});

describe("blendedCostPerMillion", () => {
  it("adds the two prices", () => {
    expect(blendedCostPerMillion(model)).toBeCloseTo(0.228, 6);
  });
});