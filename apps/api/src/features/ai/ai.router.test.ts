import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { createMemoryAiUsageRepository } from "../../../test/fakes/memory";
import { resolveAiConfig } from "./ai.config";
import { createAiRouter, stripJsonFence } from "./ai.router";
import type { AiRouterRequest } from "./ai.router";

/**
 * The schema of the answer of the tests.
 */
const answerSchema = z.object({
  message: z.string().trim().min(1),
});

/**
 * A fake Workers AI binding.
 *
 * The fake answers with the responses it was given, one per call, and it
 * records every call so that a test can assert which model was used.
 */
function createAi(responses: unknown[]) {
  const calls: { model: string; input: unknown; options: unknown }[] = [];
  let index = 0;

  const ai = {
    async run(
      model: string,
      input: unknown,
      options?: unknown,
    ): Promise<unknown> {
      calls.push({ model, input, options });

      const response = responses[Math.min(index, responses.length - 1)];
      index += 1;

      if (response instanceof Error) {
        throw response;
      }

      return response;
    },
  };

  return { ai, calls };
}

/**
 * A request of the router.
 */
function request(
  overrides: Partial<AiRouterRequest<{ message: string }>> = {},
): AiRouterRequest<{ message: string }> {
  return {
    feature: "ANALYTICS",
    task: "INSIGHT_EXPLANATION",
    messages: [{ role: "user", content: "Explain this state." }],
    schema: answerSchema,
    ...overrides,
  };
}

/**
 * Build a router over a fake binding.
 */
function createRouter(
  responses: unknown[],
  overrides: Record<string, unknown> = {},
) {
  const { ai, calls } = createAi(responses);
  const usage = createMemoryAiUsageRepository();

  const router = createAiRouter({
    ai: ai as unknown as Ai,
    config: resolveAiConfig(overrides),
    usageRepository: usage,
    now: () => new Date("2026-11-15T03:00:00.000Z"),
    createId: () => "usage-1",
  });

  return { router, calls, usage };
}

describe("the AI router", () => {
  it("returns the answer of the model when it is valid", async () => {
    const { router } = createRouter([
      { response: JSON.stringify({ message: "Buổi tập tốt." }) },
    ]);

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ message: "Buổi tập tốt." });
    expect(result.attempts).toBe(1);
    expect(result.fallbackUsed).toBe(false);
  });

  it("uses the cheapest model of the tier of the task", async () => {
    const { router, calls } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    await router.run(request());

    expect(calls[0]?.model).toBe("@cf/ibm-granite/granite-4.0-h-micro");
  });

  it("never names a model in the result of a feature", async () => {
    const { router } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const result = await router.run(request());

    expect(result.tier).toBe("CHEAP_TEXT");
  });

  it("escalates to a stronger model when the answer is invalid", async () => {
    const { router, calls } = createRouter([
      { response: JSON.stringify({ message: "" }) },
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(result.fallbackUsed).toBe(true);
    expect(result.attempts).toBeGreaterThan(1);
    expect(calls[0]?.model).not.toBe(calls[1]?.model);
  });

  it("retries the format once before it escalates", async () => {
    const { router, calls } = createRouter([
      { response: "not json" },
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(calls[0]?.model).toBe(calls[1]?.model);
    expect(result.attempts).toBe(2);
  });

  it("sends the format reminder with the retry of the format", async () => {
    const { router, calls } = createRouter([
      { response: "not json" },
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    await router.run(request());

    const first = calls[0]?.input as { messages: { content: string }[] };
    const retry = calls[1]?.input as { messages: { content: string }[] };
    expect(retry.messages).toHaveLength(first.messages.length + 1);
    expect(retry.messages.at(-1)?.content).toMatch(/JSON only/);
  });

  it("caps the answer with the output budget of the task", async () => {
    const { router, calls } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    await router.run(request());

    const input = calls[0]?.input as { max_tokens?: number };
    expect(input.max_tokens).toBe(160);
  });

  it("stops after the number of attempts of the policy", async () => {
    const { router, calls } = createRouter([{ response: "not json" }]);

    const result = await router.run(request());

    expect(result.success).toBe(false);
    expect(result.failureReason).toBe("INVALID_JSON");
    expect(calls.length).toBeLessThanOrEqual(3);
  });

  it("never makes more calls than the number of attempts of the request", async () => {
    const { router, calls } = createRouter([{ response: "not json" }], {
      AI_MAX_ATTEMPTS: "3",
    });

    await router.run(request());

    expect(calls.length).toBeLessThanOrEqual(3);
  });

  it("retries the format on a tier that holds a single model", async () => {
    const { router, calls } = createRouter([
      { response: "not json" },
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const result = await router.run(
      request({ feature: "COACH", task: "COMPLEX_REASONING" }),
    );

    expect(result.success).toBe(true);
    expect(calls[0]?.model).toBe(calls[1]?.model);
    expect(calls.length).toBe(2);
  });

  it("escalates to a stronger tier when the cheap model cannot answer", async () => {
    const { router, calls } = createRouter([{ response: "not json" }]);

    const result = await router.run(
      request({ feature: "ONBOARDING", task: "EXTRACTION" }),
    );

    expect(result.success).toBe(false);
    // The cheap model answers, retries its format, and the router then
    // climbs to the balanced text.
    expect(calls[0]?.model).toBe(calls[1]?.model);
    expect(calls[2]?.model).not.toBe(calls[0]?.model);
  });

  it("fails cleanly when the feature has no policy for the task", async () => {
    const { router, calls } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const result = await router.run(request({ task: "UNKNOWN_TASK" }));

    expect(result.success).toBe(false);
    expect(result.failureReason).toBe("NO_POLICY");
    expect(calls).toHaveLength(0);
  });

  it("fails cleanly when no model satisfies the request", async () => {
    const { router, calls } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const result = await router.run(
      request({ capabilities: ["EMBEDDING"], task: "INSIGHT_EXPLANATION" }),
    );

    expect(result.success).toBe(false);
    expect(result.failureReason).toBe("NO_CANDIDATE");
    expect(calls).toHaveLength(0);
  });

  it("never throws when the model is unavailable", async () => {
    const { router } = createRouter([new Error("The model is unavailable.")]);

    const result = await router.run(request());

    expect(result.success).toBe(false);
    expect(result.failureReason).toBe("PROVIDER_ERROR");
  });

  it("never calls a model while the gate is closed", async () => {
    const { ai, calls } = createAi([
      { response: JSON.stringify({ message: "ok" }) },
    ]);
    const usage = createMemoryAiUsageRepository();

    const router = createAiRouter({
      ai: ai as unknown as Ai,
      config: resolveAiConfig({}),
      usageRepository: usage,
      gate: { allows: async () => false },
      now: () => new Date("2026-11-15T03:00:00.000Z"),
    });

    const result = await router.run(request());

    expect(result.success).toBe(false);
    expect(result.failureReason).toBe("AI_DISABLED");
    expect(calls).toHaveLength(0);
    // A refused request costs nothing, so it writes no usage row.
    expect(usage.rows).toHaveLength(0);
  });

  it("reads the answer of a chat completion model", async () => {
    const { router } = createRouter([
      {
        object: "chat.completion",
        choices: [
          { message: { role: "assistant", content: JSON.stringify({ message: "ok" }) } },
        ],
        usage: { completion_tokens: 7 },
      },
    ]);

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ message: "ok" });
    expect(result.outputTokens).toBe(7);
  });

  it("reads an answer the model already parsed into an object", async () => {
    const { router } = createRouter([{ response: { message: "ok" } }]);

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ message: "ok" });
  });

  it("drops the thinking block of a reasoning model", async () => {
    const { router } = createRouter([
      {
        choices: [
          {
            message: {
              content: "<think>the user wants</think>\n" + JSON.stringify({ message: "ok" }),
            },
          },
        ],
      },
    ]);

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ message: "ok" });
  });

  it("tells an empty answer apart from an unreachable model", async () => {
    const { router } = createRouter([{ choices: [{ message: { content: null } }] }]);

    const result = await router.run(request());

    expect(result.success).toBe(false);
    expect(result.failureReason).toBe("EMPTY_RESPONSE");
  });

  it("logs the error of the provider without the prompt", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { router } = createRouter([new Error("3036: account limit")]);

    await router.run(
      request({ messages: [{ role: "user", content: "SECRET-PROMPT" }] }),
    );

    const logged = warn.mock.calls.map((call) => call.join(" ")).join("\n");
    expect(logged).toContain("3036: account limit");
    expect(logged).toContain("PROVIDER_ERROR");
    expect(logged).not.toContain("SECRET-PROMPT");
    warn.mockRestore();
  });

  it("gives up on a model that does not answer in time", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    try {
      const ai = { run: () => new Promise<never>(() => {}) };
      const usage = createMemoryAiUsageRepository();
      const router = createAiRouter({
        ai: ai as unknown as Ai,
        config: resolveAiConfig({ AI_TIMEOUT_MS: "1000", AI_MAX_ATTEMPTS: "1" }),
        usageRepository: usage,
        now: () => new Date("2026-11-15T03:00:00.000Z"),
        createId: () => "usage-1",
      });

      const pending = router.run(request());
      await vi.advanceTimersByTimeAsync(1000);
      const result = await pending;

      expect(result.success).toBe(false);
      expect(result.failureReason).toBe("TIMEOUT");
    } finally {
      warn.mockRestore();
      vi.useRealTimers();
    }
  });

  it("passes an abort signal to the binding", async () => {
    const { router, calls } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    await router.run(request());

    expect((calls[0]?.options as { signal?: unknown }).signal).toBeInstanceOf(
      AbortSignal,
    );
  });

  it("stops the ladder once the deadline of the request has passed", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let clock = Date.parse("2026-11-15T03:00:00.000Z");
    const calls: string[] = [];
    const ai = {
      async run(model: string) {
        calls.push(model);
        clock += 30_000;
        return { response: "not json" };
      },
    };

    const router = createAiRouter({
      ai: ai as unknown as Ai,
      config: resolveAiConfig({ AI_DEADLINE_MS: "20000" }),
      usageRepository: createMemoryAiUsageRepository(),
      now: () => new Date(clock),
      createId: () => "usage-1",
    });

    const result = await router.run(request());

    expect(calls).toHaveLength(1);
    expect(result.success).toBe(false);
    warn.mockRestore();
  });

  it("rejects an answer that the condition of the task refuses", async () => {
    const { router } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const result = await router.run(
      request({ accept: () => false }),
    );

    expect(result.success).toBe(false);
    expect(result.failureReason).toBe("VALIDATION_FAILED");
  });

  it("records the usage of a successful request", async () => {
    const { router, usage } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    await router.run(request({ userId: "user-1", promptVersion: "v1" }));

    expect(usage.rows).toHaveLength(1);
    expect(usage.rows[0]?.feature).toBe("ANALYTICS");
    expect(usage.rows[0]?.task).toBe("INSIGHT_EXPLANATION");
    expect(usage.rows[0]?.modelTier).toBe("CHEAP_TEXT");
    expect(usage.rows[0]?.success).toBe(true);
    expect(usage.rows[0]?.userId).toBe("user-1");
    expect(usage.rows[0]?.promptVersion).toBe("v1");
    expect(usage.rows[0]?.estimatedCost).toBeGreaterThan(0);
  });

  it("records the usage of a failed request", async () => {
    const { router, usage } = createRouter([new Error("boom")]);

    await router.run(request());

    expect(usage.rows).toHaveLength(1);
    expect(usage.rows[0]?.success).toBe(false);
    expect(usage.rows[0]?.failureReason).toBe("PROVIDER_ERROR");
  });

  it("never lets a failed usage write break the answer", async () => {
    const { ai } = createAi([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    const router = createAiRouter({
      ai: ai as unknown as Ai,
      config: resolveAiConfig({}),
      usageRepository: {
        createUsage: async () => {
          throw new Error("The database is unavailable.");
        },
        listUsage: async () => [],
        listUsageByFeature: async () => [],
        sumCostBetween: async () => 0,
      },
      now: () => new Date("2026-11-15T03:00:00.000Z"),
    });

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ message: "ok" });
  });

  it("routes the request through the gateway when one is configured", async () => {
    const { router, calls } = createRouter(
      [{ response: JSON.stringify({ message: "ok" }) }],
      { AI_GATEWAY_ID: "aivo-gateway" },
    );

    await router.run(request());

    expect(calls[0]?.options).toMatchObject({ gateway: { id: "aivo-gateway" } });
  });

  it("never sends the gateway when none is configured", async () => {
    const { router, calls } = createRouter([
      { response: JSON.stringify({ message: "ok" }) },
    ]);

    await router.run(request());

    expect(calls[0]?.options).not.toHaveProperty("gateway");
  });

  it("accepts a JSON answer wrapped in a markdown fence", async () => {
    const { router } = createRouter([
      {
        response: "```json\n" + JSON.stringify({ message: "ok" }) + "\n```",
      },
    ]);

    const result = await router.run(request());

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ message: "ok" });
  });
});

describe("stripJsonFence", () => {
  it("keeps a plain JSON answer", () => {
    expect(stripJsonFence('{"a":1}')).toBe('{"a":1}');
  });

  it("removes the fence of a fenced answer", () => {
    expect(stripJsonFence('```json\n{"a":1}\n```')).toBe('{"a":1}');
  });
});
