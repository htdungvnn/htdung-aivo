import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The screens of the Mobile app.
 *
 * The interface never shows the raw message of a failure: a network error,
 * a timeout and a stack trace of the client never reach the screen. A screen
 * stores a localized sentence, and the sentence comes from the code of the
 * API or from the copy of the screen.
 */
const SOURCES = [
  "src/features/nutrition/hooks/use-nutrition-diary.ts",
  "src/features/nutrition/hooks/use-food-scan.ts",
  "src/features/nutrition/screens/nutrition-meal-plan-screen.tsx",
  "src/features/nutrition/screens/nutrition-recommendations-screen.tsx",
  "src/features/onboarding/hooks/use-onboarding.tsx",
];

/**
 * The failure of a request.
 *
 * `caught.message` is the raw text of a failure. It may be in English, it may
 * carry a host name, and it may carry a stack trace. It never reaches the
 * interface.
 */
describe("the failures of the Mobile app", () => {
  it("never shows the raw message of a failure", () => {
    for (const source of SOURCES) {
      const content = readFileSync(join(process.cwd(), source), "utf8");

      expect(content, source).not.toContain("caught.message");
    }
  });
});
