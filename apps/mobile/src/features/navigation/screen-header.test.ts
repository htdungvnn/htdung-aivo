import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { stackScreenOptions } from "./motion";

/**
 * The navigation of the signed-in area of the Mobile app.
 *
 * Every layout of the signed-in area hides the native header, because the
 * native header cannot carry the eyebrow of AIVO and cannot carry the accent
 * of the brand. The consequence was that no screen rendered a back
 * affordance of its own, so a user who opened the settings or the
 * subscription had no way back except the tab bar or the edge swipe.
 */
const DESTINATIONS = [
  "src/app/(tabs)/home/_layout.tsx",
  "src/app/(tabs)/plan/_layout.tsx",
  "src/app/(tabs)/coach/_layout.tsx",
  "src/app/(tabs)/meals/_layout.tsx",
  "src/app/(tabs)/profile/_layout.tsx",
];

/**
 * The screens that are pushed on the stack of a destination.
 *
 * A screen of this list is reached from another screen, so it owes the user
 * a way back.
 */
const PUSHED_SCREENS = [
  "src/features/schedule/screens/schedule-today-screen.tsx",
  "src/features/schedule/screens/schedule-week-screen.tsx",
  // The workout home left this list: it is the "Tập luyện" tab of the Plan
  // page, which draws the header. `back-button.test.ts` covers every sub page.
  "src/features/coach/screens/exercise-picker-screen.tsx",
  "src/features/billing/screens/subscription-screen.tsx",
  "src/features/nutrition/screens/nutrition-home-screen.tsx",
  "src/features/settings/settings-screen.tsx",
];

describe("the navigation of the signed-in area", () => {
  it("gives every pushed screen a back affordance", () => {
    for (const source of PUSHED_SCREENS) {
      const content = readFileSync(join(process.cwd(), source), "utf8");

      // The screens of the settings carry the forest field and draw their
      // own back affordance. The other screens use the shared header.
      expect(
        content,
        source,
      ).toMatch(/ScreenHeader|SettingsBackButton/);
    }
  });

  it("keeps the back affordance in one primitive", () => {
    const header = readFileSync(
      join(process.cwd(), "src/components/screen-header.tsx"),
      "utf8",
    );

    expect(header).toContain("navigation.back");
    expect(header).toContain("router.back()");

    // The settings have their own primitive, because they carry the forest
    // field of the settings instead of the header of a destination.
    const settings = readFileSync(
      join(
        process.cwd(),
        "src/features/settings/components/settings-back-button.tsx",
      ),
      "utf8",
    );

    expect(settings).toContain("navigation.back");
    expect(settings).toContain("router.back()");
  });

  it("hides the native header of every destination", () => {
    // The options of every stack come from `useStackScreenOptions`, which
    // always hides the header (`motion.test.ts` keeps that true).
    expect(stackScreenOptions(false).headerShown).toBe(false);
    expect(stackScreenOptions(true).headerShown).toBe(false);

    for (const source of DESTINATIONS) {
      const content = readFileSync(join(process.cwd(), source), "utf8");

      expect(content, source).toMatch(/headerShown: false|useStackScreenOptions\(\)/);
    }
  });
});
