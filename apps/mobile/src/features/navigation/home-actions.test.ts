import { describe, expect, it } from "vitest";

import { HOME_ACTIONS, PROFILE_ROWS } from "@/features/navigation/home-actions";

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
 */
describe("the rows of the profile", () => {
  it("carries the sign-out", () => {
    const signOut = PROFILE_ROWS.find((row) => row.id === "sign-out");

    expect(signOut).toBeDefined();
    expect(signOut?.href).toBeNull();
  });

  it("reaches the settings of the app", () => {
    const settings = PROFILE_ROWS.find((row) => row.id === "settings");

    expect(settings?.href).toBe("/profile/settings");
  });
});
