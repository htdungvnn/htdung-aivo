import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * The goal of the day on the Plan tab.
 *
 * The mobile tests run without a React Native renderer, so the wiring is
 * checked on the source, like the other screens of the app.
 */
const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "components", "goal-of-day.tsx"),
  "utf8",
);

describe("the goal of the day of the plan", () => {
  it("says how many XP are missing when the server sends them", () => {
    expect(source).toContain('t("missions.goal.xpLeft", { xp: progress.remainingXp })');
  });

  it("keeps the count of the missions for an older server", () => {
    expect(source).toContain("progress.remainingXp !== undefined");
    expect(source).toContain('t("missions.goal.missionsLeft", { count: remaining })');
  });
});
