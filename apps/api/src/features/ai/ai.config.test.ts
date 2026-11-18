import { describe, expect, it } from "vitest";

import { DEFAULT_AI_MODELS } from "./ai-models.config";
import { applyOverrides, resolveAiConfig } from "./ai.config";

describe("resolveAiConfig", () => {
  it("builds a registry from the default models when the environment is empty", () => {
    const config = resolveAiConfig({});

    expect(config.registry.all).toHaveLength(DEFAULT_AI_MODELS.length);
    expect(config.registry.byTier("CHEAP_TEXT")).toHaveLength(2);
    expect(config.gatewayId).toBeNull();
    expect(config.maxAttempts).toBe(3);
  });

  it("keeps the identifier of every model of the registry", () => {
    const config = resolveAiConfig({});

    for (const model of DEFAULT_AI_MODELS) {
      expect(config.registry.find(model.id)?.tier).toBe(model.tier);
    }
  });

  it("reads the gateway of the environment", () => {
    const config = resolveAiConfig({ AI_GATEWAY_ID: "aivo-gateway" });

    expect(config.gatewayId).toBe("aivo-gateway");
  });

  it("reads the number of the attempts of the environment", () => {
    expect(resolveAiConfig({ AI_MAX_ATTEMPTS: "2" }).maxAttempts).toBe(2);
  });

  it("guards the free allowance of the day by default", () => {
    expect(resolveAiConfig({}).dailyBudgetUsd).toBe(0.11);
    expect(resolveAiConfig({ AI_DAILY_BUDGET_USD: "0.5" }).dailyBudgetUsd).toBe(0.5);
    expect(resolveAiConfig({ AI_DAILY_BUDGET_USD: "0" }).dailyBudgetUsd).toBeNull();
    expect(resolveAiConfig({ AI_DAILY_BUDGET_USD: "lots" }).dailyBudgetUsd).toBe(0.11);
    expect(resolveAiConfig({ AI_DAILY_BUDGET_USD: "-1" }).dailyBudgetUsd).toBe(0.11);
  });

  it("bounds the wait of a call and of a request", () => {
    expect(resolveAiConfig({}).timeoutMs).toBe(8_000);
    expect(resolveAiConfig({}).deadlineMs).toBe(20_000);
    expect(resolveAiConfig({ AI_TIMEOUT_MS: "5000" }).timeoutMs).toBe(5_000);
    expect(resolveAiConfig({ AI_TIMEOUT_MS: "10" }).timeoutMs).toBe(8_000);
    expect(resolveAiConfig({ AI_DEADLINE_MS: "999999" }).deadlineMs).toBe(20_000);
  });

  it("falls back to the default when the number of the attempts is invalid", () => {
    expect(resolveAiConfig({ AI_MAX_ATTEMPTS: "many" }).maxAttempts).toBe(3);
    expect(resolveAiConfig({ AI_MAX_ATTEMPTS: "0" }).maxAttempts).toBe(3);
    expect(resolveAiConfig({ AI_MAX_ATTEMPTS: "99" }).maxAttempts).toBe(3);
  });
});

describe("applyOverrides", () => {
  it("replaces the model of a position of a tier", () => {
    const models = applyOverrides(DEFAULT_AI_MODELS, {
      AI_MODEL_CHEAP_TEXT_1: "@cf/some/other-model",
    });

    const cheap = models.filter((model) => model.tier === "CHEAP_TEXT");

    expect(cheap[0]?.id).toBe("@cf/some/other-model");
    expect(cheap[1]?.id).toBe("@cf/qwen/qwen3-30b-a3b-fp8");
  });

  it("keeps the rest of the definition of the replaced model", () => {
    const models = applyOverrides(DEFAULT_AI_MODELS, {
      AI_MODEL_VISION_1: "@cf/some/other-vision",
    });

    const vision = models.find((model) => model.tier === "VISION");

    expect(vision?.id).toBe("@cf/some/other-vision");
    expect(vision?.inputCostPerMillion).toBe(0.049);
    expect(vision?.capabilities).toContain("VISION");
  });

  it("ignores an override of an unknown tier", () => {
    const models = applyOverrides(DEFAULT_AI_MODELS, {
      AI_MODEL_UNKNOWN_TIER_1: "@cf/some/other-model",
    });

    expect(models).toHaveLength(DEFAULT_AI_MODELS.length);
    expect(models.map((model) => model.id)).toEqual(
      DEFAULT_AI_MODELS.map((model) => model.id),
    );
  });

  it("ignores an override of an unknown position", () => {
    const models = applyOverrides(DEFAULT_AI_MODELS, {
      AI_MODEL_CHEAP_TEXT_99: "@cf/some/other-model",
    });

    expect(models.map((model) => model.id)).toEqual(
      DEFAULT_AI_MODELS.map((model) => model.id),
    );
  });

  it("ignores a binding that is not an override", () => {
    const models = applyOverrides(DEFAULT_AI_MODELS, {
      AI_GATEWAY_ID: "aivo-gateway",
      AI_MAX_ATTEMPTS: "2",
    });

    expect(models.map((model) => model.id)).toEqual(
      DEFAULT_AI_MODELS.map((model) => model.id),
    );
  });

  it("never mutates the default models", () => {
    applyOverrides(DEFAULT_AI_MODELS, {
      AI_MODEL_CHEAP_TEXT_1: "@cf/some/other-model",
    });

    expect(DEFAULT_AI_MODELS[0]?.id).toBe(
      "@cf/ibm-granite/granite-4.0-h-micro",
    );
  });
});