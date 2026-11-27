import { describe, expect, it } from "vitest";

import {
  AI_PROMPT_BUDGETS,
  buildCompactPrompt,
  clampText,
  compactFacts,
  encodeFacts,
  fitHistory,
  resolveAiPromptBudget,
} from "./prompt";
import { estimateAiTokens } from "./cost";
import { AI_FEATURE_POLICIES } from "./policy";

describe("compactFacts", () => {
  it("drops the values that carry no information", () => {
    expect(
      compactFacts({
        goal: "LOSE_WEIGHT",
        weightKg: null,
        heightCm: undefined,
        note: "  ",
        factors: [],
        nested: { a: null },
        streak: 0,
        done: false,
      }),
    ).toEqual({ goal: "LOSE_WEIGHT", streak: 0, done: false });
  });

  it("rounds the numbers to one decimal", () => {
    expect(compactFacts({ score: 72.456, ratio: 0.8333, count: 3 })).toEqual({
      score: 72.5,
      ratio: 0.8,
      count: 3,
    });
  });

  it("compacts the values of a list and removes the empty ones", () => {
    expect(compactFacts({ list: [{ a: null }, { a: 1.04 }, null] })).toEqual({
      list: [{ a: 1 }],
    });
  });
});

describe("encodeFacts", () => {
  it("writes compact JSON without the empty values", () => {
    expect(encodeFacts({ goal: "GAIN", weightKg: null, score: 61.26 })).toBe(
      '{"goal":"GAIN","score":61.3}',
    );
  });

  it("writes nothing for facts that are all empty", () => {
    expect(encodeFacts({ a: null, b: [] })).toBe("{}");
  });
});

describe("clampText", () => {
  it("collapses the whitespace", () => {
    expect(clampText("  a \n\n b\tc  ", 100)).toBe("a b c");
  });

  it("cuts a long text and marks the cut", () => {
    const clamped = clampText("x".repeat(50), 10);
    expect(clamped).toHaveLength(10);
    expect(clamped.endsWith("…")).toBe(true);
  });
});

describe("fitHistory", () => {
  const turns = Array.from({ length: 10 }, (_, index) => ({
    role: index % 2 === 0 ? ("user" as const) : ("coach" as const),
    content: `turn ${index} ${"word ".repeat(40)}`,
  }));

  it("keeps the most recent turns", () => {
    const fitted = fitHistory(turns, {
      maxTurns: 4,
      maxTurnChars: 1000,
      maxChars: 10_000,
    });
    expect(fitted.map((turn) => turn.content.slice(0, 6))).toEqual([
      "turn 6",
      "turn 7",
      "turn 8",
      "turn 9",
    ]);
  });

  it("clamps every turn", () => {
    const fitted = fitHistory(turns, {
      maxTurns: 4,
      maxTurnChars: 30,
      maxChars: 10_000,
    });
    expect(fitted.every((turn) => turn.content.length <= 30)).toBe(true);
  });

  it("drops the oldest turns until the history fits", () => {
    const fitted = fitHistory(turns, {
      maxTurns: 10,
      maxTurnChars: 100,
      maxChars: 250,
    });
    const total = fitted.reduce((sum, turn) => sum + turn.content.length, 0);
    expect(total).toBeLessThanOrEqual(250);
    expect(fitted.at(-1)?.content.startsWith("turn 9")).toBe(true);
  });
});

describe("buildCompactPrompt", () => {
  it("writes one short system line and the facts", () => {
    const prompt = buildCompactPrompt({
      role: "coach",
      task: "Explain the state.",
      rules: ["Max 2 sentences."],
      facts: { readiness: "LOW", score: null },
      locale: "vi",
    });

    expect(prompt.system).toContain("the coach of AIVO");
    expect(prompt.system).toContain("Vietnamese");
    expect(prompt.system).toContain("Max 2 sentences.");
    expect(prompt.user).toBe('Explain the state.\n{"readiness":"LOW"}');
  });

  it("keeps the shared safety rules", () => {
    const prompt = buildCompactPrompt({
      role: "coach",
      task: "Explain.",
      facts: {},
      locale: "en",
    });

    expect(prompt.system).toMatch(/never invent/i);
    expect(prompt.system).toMatch(/medical/i);
    expect(prompt.system).toContain("English");
  });

  it("says a missing fact is unknown, so a model never guesses", () => {
    const prompt = buildCompactPrompt({
      role: "coach",
      task: "Explain.",
      facts: {},
      locale: "vi",
    });

    expect(prompt.system).toMatch(/missing/i);
  });

  it("asks for plain text when the task is not JSON", () => {
    const prompt = buildCompactPrompt({
      role: "coach",
      task: "Explain.",
      facts: {},
      locale: "vi",
      format: "text",
    });

    expect(prompt.system).toContain("plain text only");
    expect(prompt.system).not.toContain("JSON only");
  });

  it("stays far below the old prompts", () => {
    const prompt = buildCompactPrompt({
      role: "coach",
      task: "Explain.",
      rules: ["Max 2 sentences."],
      facts: {},
      locale: "vi",
    });

    expect(estimateAiTokens(prompt.system)).toBeLessThanOrEqual(60);
  });
});

describe("the prompt budgets", () => {
  it("exist for every task that has a policy", () => {
    for (const key of Object.keys(AI_FEATURE_POLICIES)) {
      expect(AI_PROMPT_BUDGETS[key], key).toBeDefined();
    }
  });

  it("are resolved by the feature and the task", () => {
    expect(resolveAiPromptBudget("SCHEDULE", "EXPLANATION")).toEqual(
      AI_PROMPT_BUDGETS["SCHEDULE.EXPLANATION"],
    );
    expect(resolveAiPromptBudget("SCHEDULE", "UNKNOWN" as never)).toBeNull();
  });

  it("cap the answer of every task", () => {
    for (const budget of Object.values(AI_PROMPT_BUDGETS)) {
      // An embedding has no answer to cap, so its cap is zero.
      expect(budget.maxOutputTokens).toBeGreaterThanOrEqual(0);
      expect(budget.maxOutputTokens).toBeLessThanOrEqual(800);
      expect(budget.maxInputTokens).toBeGreaterThan(0);
    }
  });
});
