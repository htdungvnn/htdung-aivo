import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

const missions = { vi, en };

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

  it("shows the streak as a count, not as a sentence in capitals", () => {
    const card = readFileSync(join(process.cwd(), CARD), "utf8");

    // The number is the value of the server, with a small unit under it.
    expect(card).toMatch(/testID="streak-card-count"/);
    expect(card).toContain("streak.streak.currentStreak");
    expect(card).toContain("missions.streak.unit");
    // The sentence of the streak, with its emoji, is not the card any more.
    expect(card).not.toContain('"missions.streak"');
    expect(card).not.toContain("missions.streak.none");
    expect(card).not.toContain('textTransform: "uppercase"');
  });

  it("keeps the copy of the streak quiet in both languages", () => {
    for (const locale of ["vi", "en"] as const) {
      const copy = missions[locale];

      for (const key of [
        "missions.streak",
        "missions.streak.none",
        "missions.streak.title",
        "missions.streak.unit",
      ] as const) {
        const value: string = copy[key];

        expect(value, `${locale} ${key}`).not.toMatch(/\p{Extended_Pictographic}/u);
        // Sentence case: never a whole sentence in capitals.
        expect(value, `${locale} ${key}`).not.toBe(value.toUpperCase());
      }
    }
  });

  it("is rendered by the Plan destination", () => {
    const plan = readFileSync(join(process.cwd(), PLAN), "utf8");

    expect(plan).toContain("StreakCard");
  });

  it("is not rendered by the home screen any more", () => {
    const dashboard = readFileSync(join(process.cwd(), DASHBOARD), "utf8");

    // The Home carries its own streak card, the one of the design of the
    // Stitch project: it is not the card of the Plan.
    expect(dashboard).not.toContain('from "@/features/missions/components/streak-card"');
    expect(dashboard).not.toContain("<StreakCard />");
  });

  it("is not rendered by the widget of the missions any more", () => {
    const widget = readFileSync(join(process.cwd(), WIDGET), "utf8");

    expect(widget).not.toContain("missions.streak.title");
    expect(widget).not.toContain("streak.streak.currentStreak");
  });
});
