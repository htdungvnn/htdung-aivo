import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { Typography } from "@/constants/typography";
/**
 * The type scale of the Mobile app.
 *
 * The specification defines the roles of section 3.3 of `docs/features/ui-ux/README.md`
 * and forbids a body below 14 px. The app used to name a raw size in every
 * screen, so the scale was the sixteen sizes of the codebase and not the
 * roles of the product.
 */
const SOURCES = [
  "src/app/(tabs)/home/index.tsx",
  "src/app/(tabs)/meals/index.tsx",
  "src/app/(tabs)/plan/index.tsx",
  "src/app/(tabs)/profile/index.tsx",
  "src/features/analysis/screens/analysis-screen.tsx",
  "src/features/billing/screens/subscription-screen.tsx",
  "src/features/coach/screens/workout-picker-view.tsx",
  "src/features/coach/screens/exercise-picker-screen.tsx",
  "src/features/coach/screens/exercise-guide-screen.tsx",
  "src/features/coach/screens/coach-chat-screen.tsx",
  "src/features/dashboard/screens/dashboard-screen.tsx",
  "src/features/dashboard/components/body-metric-switch.tsx",
  "src/features/missions/components/missions-widget.tsx",
  "src/features/nutrition/screens/nutrition-home-screen.tsx",
  "src/features/nutrition/components/meal-recommendation-panel.tsx",
  "src/features/plan/components/goal-of-day.tsx",
  "src/features/plan/components/plan-of-day.tsx",
  "src/features/plan/components/meal-plan-of-day.tsx",
  "src/features/schedule/screens/schedule-today-screen.tsx",
  "src/features/schedule/screens/schedule-week-screen.tsx",
];
/**
 * The sizes that the specification forbids in the body of the app.
 *
 * A caption is 12 px and it is allowed. Anything below it is not a size of
 * the product.
 */
const FORBIDDEN = [11, 10, 9, 8];
describe("the type scale of the Mobile app", () => {
  it("never renders a body below 14 px", () => {
    for (const source of SOURCES) {
      const content = readFileSync(join(process.cwd(), source), "utf8");
      for (const size of FORBIDDEN) {
        expect(content, `${source} must not use ${size}px`).not.toContain(
          `fontSize: ${size},`,
        );
      }
    }
  });
  it("reads the roles of the shared scale", () => {
    const content = readFileSync(
      join(process.cwd(), "src/constants/typography.ts"),
      "utf8",
    );
    for (const role of [
      "display",
      "title",
      "heading",
      "subheading",
      "body",
      "small",
      "caption",
      "eyebrow",
      "metric",
    ]) {
      expect(content, role).toContain(`${role}: {`);
    }
  });
  it("keeps the body of the scale at 14 px and above", () => {
    const content = readFileSync(
      join(process.cwd(), "src/constants/typography.ts"),
      "utf8",
    );
    expect(content).toContain("fontSize: 16,");
    expect(content).toContain("fontSize: 14,");
    expect(content).not.toContain("fontSize: 13,");
  });
});

/**
 * The large roles leave room for the stacked marks of Vietnamese.
 *
 * A Vietnamese capital can carry two marks on top of each other: Ắ, Ầ, Ỗ.
 * They rise far above the cap height, and iOS clips whatever sits above the
 * line box of the first line. With a line height of 1.12 times the size, the
 * streak card read "BAT ĐAU CHUOI" where the dictionary says "BẮT ĐẦU CHUỖI".
 *
 * 1.3 is enough for sentence case, which is how the roles are used. A large
 * line written entirely in capitals needs 1.5, as the streak card does.
 */
const LARGE_ROLES = ["display", "title", "heading", "metric"] as const;

describe("the line height of the large roles", () => {
  it.each(LARGE_ROLES)("%s leaves room for the stacked marks", (role) => {
    const { fontSize, lineHeight } = Typography[role];

    expect(lineHeight / fontSize).toBeGreaterThanOrEqual(1.3);
  });
});
