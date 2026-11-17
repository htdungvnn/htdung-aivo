import { describe, expect, it } from "vitest";

import { PROFILE_SECTIONS } from "@aivo/settings-content";

import { PROFILE_ICONS } from "@/features/profile/profile-icons";

/**
 * The rows of the profile carry an icon of their own.
 *
 * Every row used to draw a chevron as its icon and a second chevron at its
 * end, so the list read as ten identical arrows.
 */
describe("the icons of the profile", () => {
  it("names an icon for every section of the profile", () => {
    for (const section of PROFILE_SECTIONS) {
      expect(PROFILE_ICONS[section.id], section.id).toBeTruthy();
    }
  });

  it("never uses the chevron of the row as the icon of a section", () => {
    for (const section of PROFILE_SECTIONS) {
      expect(PROFILE_ICONS[section.id], section.id).not.toMatch(/chevron/);
    }
  });

  it("gives every section a different icon", () => {
    const icons = PROFILE_SECTIONS.map((section) => PROFILE_ICONS[section.id]);

    expect(new Set(icons).size).toBe(icons.length);
  });
});
