import { describe, expect, it } from "vitest";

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

describe("the coach AI provider", () => {
  it("returns the summary of a valid answer", async () => {
    const { ai } = createAi({
      response: JSON.stringify({
        message: "Buổi tập tốt.",
        nextStep: "Nghỉ 1 ngày.",
      }),
    });

    const provider = new CloudflareCoachAiProvider(
      ai as unknown as Ai,
      "@cf/meta/llama-3.1-8b-instruct",
    );

    const summary = await provider.summarize(context());

    expect(summary).toEqual({
      message: "Buổi tập tốt.",
      nextStep: "Nghỉ 1 ngày.",
    });
  });

  it("rejects an answer that does not match the schema", async () => {
    const { ai } = createAi({
      response: JSON.stringify({ message: "Buổi tập tốt." }),
    });

    const provider = new CloudflareCoachAiProvider(
      ai as unknown as Ai,
      "@cf/meta/llama-3.1-8b-instruct",
    );

    const summary = await provider.summarize(context());

    expect(summary).toBeNull();
  });

  it("returns nothing when the model is unavailable", async () => {
    const { ai } = createAi(new Error("The model is unavailable."));

    const provider = new CloudflareCoachAiProvider(
      ai as unknown as Ai,
      "@cf/meta/llama-3.1-8b-instruct",
    );

    const summary = await provider.summarize(context());

    expect(summary).toBeNull();
  });

  it("returns nothing when the answer is not JSON", async () => {
    const { ai } = createAi({ response: "not json" });

    const provider = new CloudflareCoachAiProvider(
      ai as unknown as Ai,
      "@cf/meta/llama-3.1-8b-instruct",
    );

    const summary = await provider.summarize(context());

    expect(summary).toBeNull();
  });

  it("never sends the landmarks or the video to the model", async () => {
    const { ai, calls } = createAi({
      response: JSON.stringify({ message: "ok", nextStep: "ok" }),
    });

    const provider = new CloudflareCoachAiProvider(
      ai as unknown as Ai,
      "@cf/meta/llama-3.1-8b-instruct",
    );

    await provider.summarize(context());

    const serialized = JSON.stringify(calls);

    expect(serialized).not.toContain("landmark");
    expect(serialized).not.toContain("video");
    expect(serialized).not.toContain("frame");
  });

  it("sends the numbers the deterministic engine calculated", async () => {
    const { ai, calls } = createAi({
      response: JSON.stringify({ message: "ok", nextStep: "ok" }),
    });

    const provider = new CloudflareCoachAiProvider(
      ai as unknown as Ai,
      "@cf/meta/llama-3.1-8b-instruct",
    );

    await provider.summarize(context());

    const serialized = JSON.stringify(calls[0]?.input);

    expect(serialized).toContain("READY");
    expect(serialized).toContain("88");
  });
});
