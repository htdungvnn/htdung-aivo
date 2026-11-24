import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The Meals page holds two tabs side by side.
 *
 * "Thiết lập bữa ăn" carries the constraints (budget, preparation time,
 * meal), the menu of the day that matches the goal and the link to the plan
 * of the week. "Bữa ăn hôm nay" carries the dishes the server recommends for
 * that setup. The panel stays mounted, so the setup drives today's dishes.
 */
const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

const PAGE = "src/app/(tabs)/meals/index.tsx";
const PANEL = "src/features/nutrition/components/meal-recommendation-panel.tsx";

describe("the Meals page", () => {
  it("switches between the setup and today's meals with tabs", () => {
    const page = read(PAGE);

    expect(page).toContain("<PageTabsHeader");
    expect(page).toContain('"nutrition.aiMenu.setupTab"');
    expect(page).toContain('"nutrition.aiMenu.todayTab"');
    expect(page).toMatch(/params\.view === "setup"/);
  });

  it("keeps the panel mounted on both tabs", () => {
    expect(read(PAGE)).toContain("<MealRecommendationPanel view={view} />");
  });

  it("puts the constraints and the menu in the setup", () => {
    const panel = read(PANEL);

    expect(panel).toMatch(/view === "setup" \? \(\s*<MealsCard testID="meal-setup-panel"/);
    expect(panel).toMatch(/view === "setup" \? \(\s*<MealsCard testID="meal-menu-panel"/);
  });

  it("puts the recommended dishes in today's meals", () => {
    expect(read(PANEL)).toMatch(/view !== "today" \? null : isFinding/);
  });

  it("opens the plan of the week from the setup only", () => {
    expect(read(PAGE)).toMatch(/view === "setup" \? \([\s\S]*meals-open-plan/);
  });

  it("names both tabs in both languages", () => {
    expect(vi["nutrition.aiMenu.setupTab"]).toBe("Thiết lập bữa ăn");
    expect(vi["nutrition.aiMenu.todayTab"]).toBe("Bữa ăn hôm nay");
    expect(en["nutrition.aiMenu.setupTab"]).toBeTruthy();
    expect(en["nutrition.aiMenu.todayTab"]).toBeTruthy();
  });
});
