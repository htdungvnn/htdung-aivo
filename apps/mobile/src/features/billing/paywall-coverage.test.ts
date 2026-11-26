import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Every feature the API meters shows the paywall.
 *
 * The API guards the AI coach, the food scan, the meal recommendations and
 * the meal plan, and answers `BILLING_FEATURE_LOCKED` (403) or
 * `BILLING_QUOTA_EXCEEDED` (402) when the plan of the user does not allow
 * the call. Only the meal plan used to read those codes: the other screens
 * showed a generic error, so a user who ran out of quota never learned why
 * nor how to fix it.
 */
const GUARDED = [
  // POST /coach/chat — AI_COACH
  "src/features/coach/screens/coach-chat-screen.tsx",
  "src/features/coach/hooks/use-coach-chat.ts",
  // POST /nutrition/scans — NUTRITION_SCAN
  "src/features/nutrition/hooks/use-food-scan.ts",
  // POST /nutrition/recommendations, POST /nutrition/meal-plans
  "src/features/nutrition/components/meal-recommendation-panel.tsx",
  "src/features/nutrition/screens/nutrition-recommendations-screen.tsx",
  // POST /nutrition/meal-plans — MEAL_PLAN, MEAL_REPLACEMENT
  "src/features/nutrition/screens/nutrition-meal-plan-screen.tsx",
  // POST /schedule/conflicts/resolve — ADAPTIVE_SCHEDULE
  "src/features/schedule/hooks/use-schedule.ts",
];

describe("the paywall of the metered features", () => {
  it.each(GUARDED)(
    "%s never puts the whole paywall object in a dependency list",
    (file) => {
      // The hook returns a new object on every render. A callback that an
      // effect runs would then be rebuilt on every render and the effect
      // would call the API in a loop.
      const source = readFileSync(join(process.cwd(), file), "utf8");

      expect(source).not.toMatch(/\[[^\]]*\bpaywall\b[^\]]*\]\s*\)/);
    },
  );

  it.each(GUARDED)("%s reads the paywall codes of the API", (file) => {
    const source = readFileSync(join(process.cwd(), file), "utf8");

    expect(source).toContain("usePaywall");
    // `read` of the hook, called on the caught failure.
    expect(source).toMatch(/(paywall\.read|readPaywall)\(caught\)/);
  });
});
