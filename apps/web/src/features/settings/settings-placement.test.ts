import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The settings of the Web app live in the profile.
 *
 * The theme and the language controls sat in the header of the home screen,
 * which broke the rhythm of the other destinations and put a preference
 * control in the middle of a report.
 */
describe("the settings of the Web app", () => {
  const home = readFileSync(
    join(process.cwd(), "app/(app)/home/page.tsx"),
    "utf8",
  );

  const profile = readFileSync(
    join(process.cwd(), "app/(app)/profile/page.tsx"),
    "utf8",
  );

  it("does not sit in the header of the home screen", () => {
    expect(home).not.toContain("SettingsMenu");
  });

  it("lives in the profile", () => {
    expect(profile).toContain("SettingsMenu");
  });

  it("keeps the settings of the landing page where they are", () => {
    const navbar = readFileSync(
      join(process.cwd(), "src/features/landing/components/navbar.tsx"),
      "utf8",
    );

    // A visitor who has not signed in still chooses the theme and the
    // language from the landing page.
    expect(navbar).toContain("SettingsMenu");
  });
});
