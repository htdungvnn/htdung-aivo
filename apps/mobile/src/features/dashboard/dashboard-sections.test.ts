import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The sections of the dashboard show what AIVO can measure.
 *
 * AIVO has no source of steps: no HealthKit, no Health Connect, no
 * pedometer, and the API answers `stepsTracked: false` and `steps: null` for
 * every user. The ring of the steps and the note under it could only ever
 * say "missing", so they were removed at the request of the product owner.
 * The contract of the API keeps the fields, so a step source can come back.
 *
 * The "what to do next" section was removed at the same request.
 */
const DASHBOARD = "src/features/dashboard/screens/dashboard-screen.tsx";
const RINGS = "src/features/dashboard/home/components/today-rings-card.tsx";
const read = () => readFileSync(join(process.cwd(), DASHBOARD), "utf8");

describe("the dashboard", () => {
  it("shows no steps, which AIVO cannot measure", () => {
    const source = read();

    expect(source).not.toContain("dashboard-ring-steps");
    expect(source).not.toContain("dashboard.card.steps");
    expect(source).not.toContain("dashboard-steps-note");
  });

  it("shows no section of the next actions", () => {
    const source = read();

    expect(source).not.toContain("dashboard.section.recommendations");
    expect(source).not.toContain("dashboard-recommendation");
  });

  it("shows the day as the rings of what AIVO measures", () => {
    const rings = readFileSync(join(process.cwd(), RINGS), "utf8");

    expect(rings).toContain("home-ring-${ring.id}");
  });

  it("names the three rings of the day", () => {
    const dashboard = read();

    expect(dashboard).toContain('id: "calories" as const');
    expect(dashboard).toContain('id: "nutrition" as const');
    expect(dashboard).toContain('id: "workout" as const');
  });
});
