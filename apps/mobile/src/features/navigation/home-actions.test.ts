import { describe, expect, it } from "vitest";

import { PROFILE_SECTIONS } from "@aivo/settings-content";

import { HOME_ACTIONS } from "@/features/navigation/home-actions";

/**
 * The actions of the signed-in home screen.
 *
 * The home screen used to stack four buttons under the dashboard, which
 * buried the primary action of the screen. The actions are data now, so the
 * test reads them without rendering anything.
 */
describe("the actions of the home screen", () => {
  it("keeps the coach as the only primary action", () => {
    const primary = HOME_ACTIONS.filter((action) => action.variant === "primary");

    expect(primary).toHaveLength(1);
    expect(primary[0]?.id).toBe("coach");
  });

  it("offers the coach and the settings", () => {
    expect(HOME_ACTIONS.map((action) => action.id)).toEqual([
      "coach",
      "settings",
    ]);
  });

  it("opens the settings of the app", () => {
    const settings = HOME_ACTIONS.find((action) => action.id === "settings");

    expect(settings?.href).toBe("/profile/settings");
  });

  it("does not carry the sign-out", () => {
    expect(HOME_ACTIONS.map((action) => action.id)).not.toContain("sign-out");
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
