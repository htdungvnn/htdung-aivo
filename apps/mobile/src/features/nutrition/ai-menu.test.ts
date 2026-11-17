import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The AI menu of the Meals destination.
 *
 * The destination asks the user for a budget and a preparation time, and the
 * server answers the dishes that fit those constraints and the menu that
 * matches the goal of the user.
 */
const MEALS = "src/app/(tabs)/meals/index.tsx";
const PANEL = "src/features/nutrition/components/meal-recommendation-panel.tsx";

describe("the AI menu of the Meals destination", () => {
  it("is the first thing the tab shows", () => {
    const meals = readFileSync(join(process.cwd(), MEALS), "utf8");

    expect(meals).toContain("MealRecommendationPanel");
  });

  it("asks the server for the dishes that match the constraints", () => {
    const panel = readFileSync(join(process.cwd(), PANEL), "utf8");

    expect(panel).toContain("getRecommendations");
    expect(panel).toContain("budgetAmount");
    expect(panel).toContain("maxTimeMinutes");
  });

  it("asks the server for the menu that matches the goal", () => {
    const panel = readFileSync(join(process.cwd(), PANEL), "utf8");

    expect(panel).toContain("createMealPlan");
    expect(panel).toContain("maxPreparationMinutes");
  });

  it("takes a budget and a time typed by the user", () => {
    const panel = readFileSync(join(process.cwd(), PANEL), "utf8");

    expect(panel).toContain("meal-budget-input");
    expect(panel).toContain("meal-time-input");
  });

  it("keeps the plan of the user one tap away, inside the Meals tab", () => {
    // The plan used to open in the Plan tab, so the tab bar switched under
    // the user and the back button led to the Plan instead of the menu.
    const meals = readFileSync(join(process.cwd(), MEALS), "utf8");

    expect(meals).toContain('router.push("/meals/plan")');
    expect(meals).not.toContain("/plan/nutrition/meal-plan");
  });
});

describe("the copy of the AI menu", () => {
  it("has an English sentence", () => {
    expect(en["nutrition.aiMenu.title"]).toBe("AI SUGGESTIONS");
    expect(en["nutrition.aiMenu.budget"]).toBe("Budget");
    expect(en["nutrition.aiMenu.time"]).toBe("Preparation time");
  });

  it("has a Vietnamese sentence", () => {
    expect(vi["nutrition.aiMenu.title"]).toBe("GỢI Ý AI");
    expect(vi["nutrition.aiMenu.budget"]).toBe("Ngân sách");
    expect(vi["nutrition.aiMenu.time"]).toBe("Thời gian nấu");
  });
});
