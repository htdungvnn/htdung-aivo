import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The screens of the signed-in area.
 *
 * Every screen of the area is rendered inside the `<main id="main">` of the
 * shell, so a screen may not open a second main region.
 */
const SCREENS = [
  "src/features/analysis/analysis-dashboard.tsx",
  "src/features/billing/subscription-screen.tsx",
  "src/features/coach/coach-guide-screen.tsx",
  "src/features/coach/coach-history-screen.tsx",
  "src/features/coach/coach-overview-screen.tsx",
  "src/features/dashboard/dashboard-screen.tsx",
  "src/features/nutrition/meal-plan-screen.tsx",
  "src/features/nutrition/nutrition-home.tsx",
  "src/features/nutrition/recommendations-screen.tsx",
  "src/features/nutrition/scan-flow.tsx",
  "src/features/plan/plan-screen.tsx",
  "src/features/schedule/schedule-today-screen.tsx",
  "src/features/schedule/schedule-week-screen.tsx",
  "src/features/weekly-report/weekly-report-list.tsx",
  "src/features/weekly-report/weekly-report-screen.tsx",
];

/**
 * The shell owns the main region.
 *
 * A page may only carry one main landmark, and the shell already declares
 * it. A screen that opens a second one makes a screen reader announce two
 * main regions, which loses the structure of the page.
 */
describe("the landmarks of the signed-in area", () => {
  it("opens no second main region", () => {
    for (const screen of SCREENS) {
      const source = readFileSync(join(process.cwd(), screen), "utf8");

      expect(source, screen).not.toContain("<main");
      expect(source, screen).not.toContain("</main>");
    }
  });

  it("keeps the main region of the shell", () => {
    const shell = readFileSync(
      join(process.cwd(), "src/features/navigation/app-shell.tsx"),
      "utf8",
    );

    expect(shell).toContain('<main className="flex-1" id="main">');
  });
});
