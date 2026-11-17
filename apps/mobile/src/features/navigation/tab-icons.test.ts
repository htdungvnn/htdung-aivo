import { describe, expect, it } from "vitest";

import { TAB_ICONS } from "@/features/navigation/tab-icons";

/**
 * The tab bar of the Mobile app draws vector icons.
 *
 * The bar used to carry four PNG icons, so the navigation of the app was
 * drawn differently from the navigation of the Web app, and the icons were
 * never tinted by the theme.
 */
describe("the icons of the tab bar", () => {
  it("names a vector icon for every destination but the coach", () => {
    // The Progress has no tab on mobile: it is the analysis of the assistant.
    expect(Object.keys(TAB_ICONS).sort()).toEqual([
      "home",
      "meals",
      "plan",
      "profile",
    ]);
  });

  it("names an SF Symbol and a Material Symbol for every destination", () => {
    for (const [destination, icon] of Object.entries(TAB_ICONS)) {
      expect(icon.sf.default, destination).toBeTruthy();
      expect(icon.sf.selected, destination).toBeTruthy();
      expect(icon.md.default, destination).toBeTruthy();
      expect(icon.md.selected, destination).toBeTruthy();
    }
  });

  it("marks the selected state with a filled symbol where the platform has one", () => {
    // The calendar, the fork and the gear have no filled Material variant, so
    // their state on Android is carried by the tint of the bar. The gear of
    // the settings has a filled SF Symbol on iOS.
    expect(TAB_ICONS.home.sf.selected).not.toBe(TAB_ICONS.home.sf.default);
    expect(TAB_ICONS.home.md.selected).not.toBe(TAB_ICONS.home.md.default);
    expect(TAB_ICONS.profile.sf.selected).not.toBe(TAB_ICONS.profile.sf.default);
  });

  it("never carries a PNG icon of a generic destination", () => {
    for (const icon of Object.values(TAB_ICONS)) {
      expect(icon).not.toHaveProperty("src");
    }
  });
});
