import { beforeEach, describe, expect, it } from "vitest";

import {
  createMemoryAiControlRepository,
  createMemoryAiUsageRepository,
} from "../../../test/fakes/memory";
import { AiGate, resetAiGateCache } from "./ai-gate";

const NOON = "2026-11-17T12:00:00.000Z";

async function spend(
  usage: ReturnType<typeof createMemoryAiUsageRepository>,
  cost: number,
  at = NOON,
) {
  await usage.createUsage({
    id: crypto.randomUUID(),
    userId: null,
    feature: "COACH",
    task: "CHAT",
    modelTier: "CHEAP_TEXT",
    model: "m",
    attempts: 1,
    fallbackUsed: false,
    inputTokens: 1,
    outputTokens: 1,
    estimatedCost: cost,
    actualCost: null,
    latencyMs: 1,
    success: true,
    failureReason: null,
    promptVersion: null,
    now: at,
  });
}

function createGate(options: {
  enabled?: boolean;
  dailyBudgetUsd?: number | null;
  clock?: { value: number };
} = {}) {
  const control = createMemoryAiControlRepository(
    options.enabled === undefined
      ? null
      : { enabled: options.enabled, reason: null, updatedAt: NOON },
  );
  const usage = createMemoryAiUsageRepository();
  const clock = options.clock ?? { value: Date.parse(NOON) };

  const gate = new AiGate({
    controlRepository: control,
    usageRepository: usage,
    dailyBudgetUsd:
      options.dailyBudgetUsd === undefined ? 0.11 : options.dailyBudgetUsd,
    now: () => new Date(clock.value),
  });

  return { gate, control, usage, clock };
}

describe("the gate of the AI", () => {
  beforeEach(() => resetAiGateCache());

  it("lets the models run when the switch was never written", async () => {
    const { gate } = createGate();

    expect(await gate.allows()).toBe(true);
  });

  it("refuses every call once the switch is off", async () => {
    const { gate } = createGate({ enabled: false });

    expect(await gate.allows()).toBe(false);
    expect((await gate.state()).blockedBy).toBe("MANUAL");
  });

  it("refuses every call once the spending of the day reaches the budget", async () => {
    const { gate, usage } = createGate({ dailyBudgetUsd: 0.1 });
    await spend(usage, 0.06);
    await spend(usage, 0.05);

    expect(await gate.allows()).toBe(false);

    const state = await gate.state();
    expect(state.blockedBy).toBe("DAILY_BUDGET");
    expect(state.spentTodayUsd).toBeCloseTo(0.11);
  });

  it("only counts the spending of the current UTC day", async () => {
    const { gate, usage } = createGate({ dailyBudgetUsd: 0.1 });
    await spend(usage, 5, "2026-11-16T23:59:59.000Z");

    expect(await gate.allows()).toBe(true);
  });

  it("has no automatic limit when the budget is disabled", async () => {
    const { gate, usage } = createGate({ dailyBudgetUsd: null });
    await spend(usage, 99);

    expect(await gate.allows()).toBe(true);
  });

  it("reads the database at most once per cache window", async () => {
    const clock = { value: Date.parse(NOON) };
    const { gate, control } = createGate({ enabled: true, clock });

    expect(await gate.allows()).toBe(true);
    await control.saveControl({ enabled: false, reason: null, now: NOON });

    // The cached answer holds until the window has passed.
    expect(await gate.allows()).toBe(true);

    clock.value += 31_000;
    expect(await gate.allows()).toBe(false);
  });

  it("applies a change of the switch at once in its own isolate", async () => {
    const { gate } = createGate({ enabled: true });

    expect(await gate.allows()).toBe(true);
    await gate.setEnabled(false, "FREE_QUOTA_EXCEEDED");

    expect(await gate.allows()).toBe(false);
    expect((await gate.state()).reason).toBe("FREE_QUOTA_EXCEEDED");
  });

  it("lets the models run when the database cannot be read", async () => {
    const gate = new AiGate({
      controlRepository: {
        findControl: async () => {
          throw new Error("D1 down");
        },
        saveControl: async () => {
          throw new Error("D1 down");
        },
      },
      usageRepository: createMemoryAiUsageRepository(),
      dailyBudgetUsd: 0.11,
      now: () => new Date(NOON),
    });

    expect(await gate.allows()).toBe(true);
  });
});
