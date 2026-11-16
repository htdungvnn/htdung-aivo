import { describe, expect, it } from "vitest";

import type { AnalysisDimensionResponse } from "@aivo/types";

import { dimensionPath, narrowDimension } from "./dimension-domain";

describe("dimensionPath", () => {
  it("names the path of every dimension", () => {
    expect(dimensionPath("body")).toBe("body");
    expect(dimensionPath("nutrition")).toBe("nutrition");
    expect(dimensionPath("movement")).toBe("movement");
    expect(dimensionPath("recovery")).toBe("recovery");
    expect(dimensionPath("insights")).toBe("insights");
  });

  it("uses the plural path of the workout", () => {
    expect(dimensionPath("workout")).toBe("workouts");
  });
});

describe("narrowDimension", () => {
  it("keeps the body of the answer", () => {
    const response = {
      period: "30d",
      from: "2026-10-16",
      to: "2026-11-14",
      body: { currentWeightKg: 76 },
      goal: { type: "weight_loss", progressPercent: 0.4 },
    } as unknown as AnalysisDimensionResponse;

    const domain = narrowDimension("body", response);

    expect(domain.from).toBe("2026-10-16");
    expect(domain.to).toBe("2026-11-14");
    expect(domain.body).toEqual({ currentWeightKg: 76 });
    expect(domain.goal).toEqual({ type: "weight_loss", progressPercent: 0.4 });
    expect(domain.nutrition).toBeUndefined();
  });

  it("keeps the nutrition of the answer", () => {
    const response = {
      period: "30d",
      from: "2026-10-16",
      to: "2026-11-14",
      nutrition: { averageCalories: 1900 },
    } as unknown as AnalysisDimensionResponse;

    const domain = narrowDimension("nutrition", response);

    expect(domain.nutrition).toEqual({ averageCalories: 1900 });
    expect(domain.body).toBeUndefined();
  });

  it("keeps the insights of the answer", () => {
    const response = {
      period: "30d",
      from: "2026-10-16",
      to: "2026-11-14",
      insights: [{ id: "a" }],
    } as unknown as AnalysisDimensionResponse;

    const domain = narrowDimension("insights", response);

    expect(domain.insights).toEqual([{ id: "a" }]);
  });

  it("shows an empty insight list instead of nothing", () => {
    const response = {
      period: "30d",
      from: "2026-10-16",
      to: "2026-11-14",
    } as unknown as AnalysisDimensionResponse;

    const domain = narrowDimension("insights", response);

    expect(domain.insights).toEqual([]);
  });
});
