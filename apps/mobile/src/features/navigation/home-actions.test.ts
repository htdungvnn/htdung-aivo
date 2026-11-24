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
  it("leaves the body and the goals to the information of the user", () => {
    // The body of the user and the goal of the user live on the page of the
    // information of the user, which the button at the top right of every
    // page opens. The tab of the profile holds the settings of the app and
    // of the account.
    const ids = PROFILE_SECTIONS.map((section) => section.id);

    expect(ids).not.toContain("personal");
    expect(ids).not.toContain("body");
    expect(ids).not.toContain("goals");
  });

  it("never carries a route twice", () => {
    const routes = PROFILE_SECTIONS.map((section) => section.href);

    expect(new Set(routes).size).toBe(routes.length);
  });
});
