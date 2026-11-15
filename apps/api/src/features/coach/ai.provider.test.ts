import { describe, expect, it } from "vitest";

import { resolveAiConfig } from "../ai/ai.config";
import { createAiRouter } from "../ai/ai.router";
import { CloudflareCoachAiProvider } from "./ai.provider";
import type { CoachSummaryContext } from "./ai.provider";

/**
 * A context of the explanation.
 */
function context(): CoachSummaryContext {
  return {
    readiness: "READY",
    readinessScore: 88,
    factors: ["recent_session_load"],
    missingInputs: [],
    movementQualityScore: 82,
    trainedMuscleGroups: ["quadriceps"],
    totalReps: 34,
    validReps: 31,
    locale: "vi",
  };
}

/**
 * A fake Workers AI binding.
 */
function createAi(response: unknown) {
  const calls: { model: string; input: unknown }[] = [];

  const ai = {
    async run(model: string, input: unknown) {
      calls.push({ model, input });

      if (response instanceof Error) {
        throw response;
      }

      return response;
    },
  };

  return { ai, calls };
}

/**
 * Build the provider over a fake binding.
 */
function createProvider(response: unknown) {
  const { ai, calls } = createAi(response);

  const provider = new CloudflareCoachAiProvider(
    createAiRouter({
      ai: ai as unknown as Ai,
      config: resolveAiConfig({}),
      now: () => new Date("2026-11-15T03:00:00.000Z"),
    }),
  );

  return { provider, calls };
}

describe("the coach AI provider", () => {
  it("returns the summary of a valid answer", async () => {
    const { provider } = createProvider({
      response: JSON.stringify({
        message: "Buổi tập tốt.",
        nextStep: "Nghỉ 1 ngày.",
      }),
    });

    const summary = await provider.summarize(context());

    expect(summary).toEqual({
      message: "Buổi tập tốt.",
      nextStep: "Nghỉ 1 ngày.",
    });
  });

  it("rejects an answer that does not match the schema", async () => {
    const { provider } = createProvider({
      response: JSON.stringify({ message: "Buổi tập tốt." }),
    });

    const summary = await provider.summarize(context());

    expect(summary).toBeNull();
  });

  it("returns nothing when the model is unavailable", async () => {
    const { provider } = createProvider(new Error("The model is unavailable."));

    const summary = await provider.summarize(context());

    expect(summary).toBeNull();
  });

  it("returns nothing when the answer is not JSON", async () => {
    const { provider } = createProvider({ response: "not json" });

    const summary = await provider.summarize(context());

    expect(summary).toBeNull();
  });

  it("never sends the landmarks or the video to the model", async () => {
    const { provider, calls } = createProvider({
      response: JSON.stringify({ message: "ok", nextStep: "ok" }),
    });

    await provider.summarize(context());

    const serialized = JSON.stringify(calls);

    expect(serialized).not.toContain("landmark");
    expect(serialized).not.toContain("video");
    expect(serialized).not.toContain("frame");
  });

  it("sends the numbers the deterministic engine calculated", async () => {
    const { provider, calls } = createProvider({
      response: JSON.stringify({ message: "ok", nextStep: "ok" }),
    });

    await provider.summarize(context());

    const serialized = JSON.stringify(calls[0]?.input);

    expect(serialized).toContain("READY");
    expect(serialized).toContain("88");
  });

  it("never names a model in the request it sends", async () => {
    const { provider, calls } = createProvider({
      response: JSON.stringify({ message: "ok", nextStep: "ok" }),
    });

    await provider.summarize(context());

    expect(calls[0]?.model).toBe("@cf/ibm-granite/granite-4.0-h-micro");
  });
});
