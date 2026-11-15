import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The streak of the day.
 *
 * The streak used to live on the home screen, inside the widget of the
 * missions. The Plan tab owns it now, because the plan of the day is
 * decided by how the streak stands.
 */
const DASHBOARD = "src/features/dashboard/screens/dashboard-screen.tsx";
const PLAN = "src/app/(tabs)/plan/index.tsx";
const WIDGET = "src/features/missions/components/missions-widget.tsx";
const CARD = "src/features/missions/components/streak-card.tsx";

describe("the streak of the day", () => {
  it("has a card of its own", () => {
    const card = readFileSync(join(process.cwd(), CARD), "utf8");

    expect(card).toContain("export function StreakCard");
    expect(card).toContain("missions.streak.title");
  });

  it("is rendered by the Plan destination", () => {
    const plan = readFileSync(join(process.cwd(), PLAN), "utf8");

    expect(plan).toContain("StreakCard");
  });

  it("is not rendered by the home screen any more", () => {
    const dashboard = readFileSync(join(process.cwd(), DASHBOARD), "utf8");

    expect(dashboard).not.toContain("StreakCard");
  });

  it("is not rendered by the widget of the missions any more", () => {
    const widget = readFileSync(join(process.cwd(), WIDGET), "utf8");

    expect(widget).not.toContain("missions.streak.title");
    expect(widget).not.toContain("streak.streak.currentStreak");
  });
});
