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
    expect(Object.keys(TAB_ICONS).sort()).toEqual([
      "home",
      "meals",
      "plan",
      "profile",
      "progress",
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
    // The calendar and the chart have no filled Material variant, so the
    // state of those two is carried by the tint of the bar.
    const filled = ["home", "profile"];

    for (const [destination, icon] of Object.entries(TAB_ICONS)) {
      if (!filled.includes(destination)) {
        continue;
      }

      expect(icon.sf.selected, destination).not.toBe(icon.sf.default);
      expect(icon.md.selected, destination).not.toBe(icon.md.default);
    }
  });

  it("never carries a PNG icon of a generic destination", () => {
    for (const icon of Object.values(TAB_ICONS)) {
      expect(icon).not.toHaveProperty("src");
    }
  });
});
