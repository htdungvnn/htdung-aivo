import { describe, expect, it } from "vitest";

import {
  AI_BUDGET_TIERS,
  AI_ESCALATION_LADDER,
  AI_FEATURE_POLICIES,
  AI_MAX_ATTEMPTS,
  resolveAiPolicy,
} from "./policy";

describe("the feature policies", () => {
  it("resolves the policy of a feature and a task", () => {
    const policy = resolveAiPolicy("NUTRITION", "FOOD_IMAGE_RECOGNITION");

    expect(policy?.tier).toBe("VISION");
  });

  it("resolves nothing for a task without a policy", () => {
    expect(resolveAiPolicy("NUTRITION", "UNKNOWN_TASK")).toBeNull();
  });

  it("gives every policy a tier, a budget and a number of attempts", () => {
    for (const [key, policy] of Object.entries(AI_FEATURE_POLICIES)) {
      expect(policy.tier, key).toBeTruthy();
      expect(policy.budget, key).toBeTruthy();
      expect(policy.maxAttempts, key).toBeGreaterThan(0);
      expect(policy.maxAttempts, key).toBeLessThanOrEqual(3);
    }
  });

  it("keeps the attempts of a policy inside the budget of the task", () => {
    for (const [key, policy] of Object.entries(AI_FEATURE_POLICIES)) {
      const budget = AI_BUDGET_TIERS[policy.budget];

      expect(policy.maxAttempts, key).toBeLessThanOrEqual(budget.defaultAttempts);
    }
  });

  it("never lets a request run more than three attempts", () => {
    for (const [key, policy] of Object.entries(AI_FEATURE_POLICIES)) {
      expect(policy.maxAttempts, key).toBeLessThanOrEqual(AI_MAX_ATTEMPTS);
    }
  });

  it("never puts the authentication on a model", () => {
    expect(Object.keys(AI_FEATURE_POLICIES)).not.toContain("AUTH.LOGIN");
  });
});

describe("the escalation ladder", () => {
  it("starts at the cheap text and ends at the strong reasoning", () => {
    expect(AI_ESCALATION_LADDER[0]).toBe("CHEAP_TEXT");
    expect(AI_ESCALATION_LADDER.at(-1)).toBe("STRONG_REASONING");
  });

  it("holds the tiers in the order of their strength", () => {
    expect(AI_ESCALATION_LADDER).toEqual([
      "CHEAP_TEXT",
      "BALANCED_TEXT",
      "STRONG_REASONING",
    ]);
  });
});

describe("the budget tiers", () => {
  it("gives every budget a positive cost factor", () => {
    for (const [key, budget] of Object.entries(AI_BUDGET_TIERS)) {
      expect(budget.costFactor, key).toBeGreaterThan(0);
    }
  });

  it("gives a bigger budget to a bigger allowance", () => {
    expect(AI_BUDGET_TIERS.VERY_LOW.costFactor).toBeLessThan(
      AI_BUDGET_TIERS.LOW.costFactor,
    );
    expect(AI_BUDGET_TIERS.LOW.costFactor).toBeLessThan(
      AI_BUDGET_TIERS.MEDIUM.costFactor,
    );
    expect(AI_BUDGET_TIERS.MEDIUM.costFactor).toBeLessThan(
      AI_BUDGET_TIERS.HIGH.costFactor,
    );
  });

  it("lets the cheapest budget still reach the next tier", () => {
    // The escalation of the specification is "CHEAP_TEXT → BALANCED_TEXT".
    // The cheapest balanced model costs about three and a half times the
    // cheapest cheap model, so a budget below four would make the
    // escalation unreachable for the tasks with the smallest budget.
    const cheapestCheap = 0.017 + 0.112;
    const cheapestBalanced = 0.06 + 0.4;
    const ratio = cheapestBalanced / cheapestCheap;

    expect(AI_BUDGET_TIERS.VERY_LOW.costFactor).toBeGreaterThanOrEqual(ratio);
  });
});