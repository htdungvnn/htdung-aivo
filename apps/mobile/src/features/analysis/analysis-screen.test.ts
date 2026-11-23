import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The analysis screen of the assistant.
 *
 * The screen renders the report of the server. The rule of the repository is
 * that a screen never calculates a metric: the view model of the shared
 * package does it, so the test pins the boundary between the two.
 */
const SCREEN = "src/features/analysis/screens/analysis-screen.tsx";
const REPORT = "../../packages/analysis-content/src/report.ts";

describe("the analysis screen", () => {
  it("reads the report of the shared package", () => {
    const screen = readFileSync(join(process.cwd(), SCREEN), "utf8");

    expect(screen).toContain("reportOf");
    expect(screen).toContain("const report = useMemo(");
  });

  it("calculates no metric of its own", () => {
    const screen = readFileSync(join(process.cwd(), SCREEN), "utf8");

    // A number the screen builds itself would drift from the engine.
    expect(screen).not.toMatch(/toFixed\(/);
    expect(screen).not.toMatch(/Math\.round\([^)]*\/[^)]*\)/);
    expect(screen).not.toMatch(/Math\.min\(1,/);
  });

  it("reads the numbers of the overview only for the charts", () => {
    const screen = readFileSync(join(process.cwd(), SCREEN), "utf8");

    // The charts read the series of the overview, because a chart library
    // needs the points. Every other number comes from the report.
    expect(screen).toContain("overview.body.weightSeries");
    expect(screen).toContain("overview.nutrition.caloriesSeries");
  });
});

describe("the report of the analysis", () => {
  it("lives in the shared package", () => {
    const report = readFileSync(join(process.cwd(), REPORT), "utf8");

    expect(report).toContain("export function reportOf(");
    expect(report).toContain("export function bodyBlock(");
    expect(report).toContain("export function nutritionBlock(");
    expect(report).toContain("export function workoutBlock(");
  });
});
