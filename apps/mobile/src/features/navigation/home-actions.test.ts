import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { PROFILE_SECTIONS } from "@aivo/settings-content";

/**
 * The home screen carries the health, not a launcher.
 *
 * The home screen used to open with two buttons, the coach and the
 * settings. Both already have a place of their own: the coach is a tab of
 * the bar and the settings live in the profile. The buttons were removed at
 * the request of the product owner, so the dashboard opens the screen.
 */
const HOME = "src/app/(tabs)/home/index.tsx";

describe("the home screen", () => {
  it("opens without the buttons of the coach and of the settings", () => {
    const home = readFileSync(join(process.cwd(), HOME), "utf8");

    expect(home).not.toContain("HOME_ACTIONS");
    expect(home).not.toContain("<Button");
    expect(home).toContain("DashboardContent");
  });

  it("drops the catalog of the actions with them", () => {
    expect(
      existsSync(join(process.cwd(), "src/features/navigation/home-actions.ts")),
    ).toBe(false);
  });
});

/**
 * The profile destination owns the sign-out.
 *
 * The rows of the profile come from the shared catalog, so the Web app and
 * the Mobile app show the same sections in the same order.
 */
describe("the sections of the profile", () => {
  it("carries the weight of the user", () => {
    const personal = PROFILE_SECTIONS.find((section) => section.id === "personal");

    expect(personal?.href).toBe("/profile/personal");
  });

  it("carries the goals of the user", () => {
    const goals = PROFILE_SECTIONS.find((section) => section.id === "goals");

    expect(goals?.href).toBe("/profile/goals");
  });

  it("never carries a route twice", () => {
    const routes = PROFILE_SECTIONS.map((section) => section.href);

    expect(new Set(routes).size).toBe(routes.length);
  });
});
