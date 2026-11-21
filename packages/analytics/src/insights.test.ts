import { describe, expect, it } from "vitest";

import {
  buildInsight,
  buildInsights,
  INSIGHT_PRIORITIES,
  sortInsights,
  topInsights,
} from "./insights";

/**
 * The inputs of the insight engine, without the optional values.
 */
function inputs(
  overrides: Partial<Parameters<typeof buildInsights>[0]> = {},
) {
  return {
    currentWeightKg: 76.8,
    weightChangeKg: -1.6,
    weightTrend: "down" as const,
    goalProgress: 0.68,
    calorieAdherence: 0.84,
    proteinAdherence: 0.71,
    completedSessions: 4,
    previousCompletedSessions: 3,
    movementQuality: 89,
    movementTrend: "up" as const,
    recoveryState: "moderate_recovery_needed" as const,
    createdAt: "2026-11-14T00:00:00.000Z",
    ...overrides,
  };
}

describe("the priority of an insight", () => {
  it("comes from the category", () => {
    const insight = buildInsight({
      id: "a",
      category: "recovery",
      type: "attention",
      title: { key: "t" },
      message: { key: "m" },
      evidence: [],
      createdAt: "2026-11-14T00:00:00.000Z",
    });

    expect(insight.priority).toBe(INSIGHT_PRIORITIES.recovery);
  });

  it("puts the recovery before the goal", () => {
    expect(INSIGHT_PRIORITIES.recovery).toBeGreaterThan(
      INSIGHT_PRIORITIES.goal,
    );
  });

  it("puts the habits last", () => {
    expect(INSIGHT_PRIORITIES.activity).toBeLessThan(
      INSIGHT_PRIORITIES.nutrition,
    );
  });
});

describe("the insights of a period", () => {
  it("calls out a low protein adherence", () => {
    const insights = buildInsights(inputs({ proteinAdherence: 0.42 }));

    expect(insights.map((insight) => insight.id)).toContain(
      "protein-adherence-low",
    );
  });

  it("keeps the evidence of an insight", () => {
    const insights = buildInsights(inputs({ proteinAdherence: 0.42 }));
    const insight = insights.find(
      (entry) => entry.id === "protein-adherence-low",
    );

    expect(insight!.evidence[0]!.metric).toBe("nutrition.protein_adherence");
    expect(insight!.evidence[0]!.current).toBe(42);
  });

  it("says nothing when the adherence is good", () => {
    const insights = buildInsights(inputs({ proteinAdherence: 0.9 }));

    expect(insights.map((insight) => insight.id)).not.toContain(
      "protein-adherence-low",
    );
  });

  it("says nothing when the metric is missing", () => {
    const insights = buildInsights(inputs({ proteinAdherence: null }));

    expect(insights.map((insight) => insight.id)).not.toContain(
      "protein-adherence-low",
    );
  });

  it("calls out a recovery day", () => {
    const insights = buildInsights(
      inputs({ recoveryState: "recovery_recommended" }),
    );

    expect(insights.map((insight) => insight.id)).toContain(
      "recovery-recommended",
    );
  });

  it("reports an improved consistency", () => {
    const insights = buildInsights(
      inputs({ completedSessions: 5, previousCompletedSessions: 3 }),
    );

    expect(insights.map((insight) => insight.id)).toContain(
      "workout-consistency-improved",
    );
  });

  it("reports a slow progress towards the goal", () => {
    const insights = buildInsights(inputs({ goalProgress: 0.1 }));

    expect(insights.map((insight) => insight.id)).toContain(
      "goal-progress-low",
    );
  });

  it("sorts the recovery before the nutrition", () => {
    const insights = buildInsights(
      inputs({ recoveryState: "recovery_recommended", proteinAdherence: 0.4 }),
    );

    expect(insights[0]!.category).toBe("recovery");
  });
});

describe("the insights of the overview", () => {
  it("shows a limited number of insights", () => {
    const insights = buildInsights(
      inputs({
        recoveryState: "recovery_recommended",
        proteinAdherence: 0.4,
        calorieAdherence: 0.4,
        goalProgress: 0.1,
      }),
    );

    expect(topInsights(insights).length).toBeLessThanOrEqual(5);
  });

  it("sorts the insights by priority", () => {
    const sorted = sortInsights([
      buildInsight({
        id: "b",
        category: "body",
        type: "neutral",
        title: { key: "t" },
        message: { key: "m" },
        evidence: [],
        createdAt: "2026-11-14T00:00:00.000Z",
      }),
      buildInsight({
        id: "a",
        category: "recovery",
        type: "attention",
        title: { key: "t" },
        message: { key: "m" },
        evidence: [],
        createdAt: "2026-11-14T00:00:00.000Z",
      }),
    ]);

    expect(sorted[0]!.id).toBe("a");
  });
});
