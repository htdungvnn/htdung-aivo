import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { PLAN_SECTIONS } from "@/features/navigation/plan-sections";

/**
 * The Plan destination.
 *
 * The page holds two views side by side, the plan of the day and the
 * workout. The rows of the plan open the screens of the plan; the workout is
 * a tab of the page, not a row.
 */
const PLAN = "src/app/(tabs)/plan/index.tsx";

describe("the Plan destination", () => {
  it("lists the sections of the plan", () => {
    expect(PLAN_SECTIONS.map((section) => section.id)).toEqual([
      "today",
      "week",
      "missions",
    ]);
  });

  it("opens the plan of the day first", () => {
    expect(PLAN_SECTIONS[0]?.href).toBe("/plan/today");
  });

  it("shows the workout as a tab of the same page", () => {
    const page = readFileSync(join(process.cwd(), PLAN), "utf8");

    expect(page).toContain("<PageTabsHeader");
    expect(page).toContain("WorkoutPickerView");
    expect(PLAN_SECTIONS.map((section) => section.href)).not.toContain(
      "/plan/workout",
    );
  });

  it("does not carry the nutrition, which has a tab of its own", () => {
    const hrefs = PLAN_SECTIONS.map((section) => section.href);

    expect(hrefs).not.toContain("/plan/nutrition");
    expect(hrefs).not.toContain("/plan/nutrition/meal-plan");
  });

  it("gives every section an icon", () => {
    for (const section of PLAN_SECTIONS) {
      expect(section.icon, section.id).toBeTruthy();
    }
  });
});
