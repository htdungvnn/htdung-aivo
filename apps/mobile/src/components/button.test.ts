import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The button of the Mobile app.
 *
 * The sign-in screen used to own the only button of the app, and every other
 * screen built its own `Pressable`. The result was that a button of the
 * schedule did not look like a button of the dashboard, and neither matched
 * the Web.
 */
const BUTTON = "src/components/button.tsx";

/**
 * The screens that carry an action of their own.
 *
 * A screen of this list renders a `Pressable` that acts as a button, so it
 * should render the shared button instead.
 */
// The home screen left this list when its two buttons were removed at the
// request of the product owner: it no longer carries an action of its own.
const SCREENS = [
  "src/features/coach/screens/coach-home-screen.tsx",
  "src/features/nutrition/screens/nutrition-home-screen.tsx",
];

describe("the button of the Mobile app", () => {
  it("offers the weights of the Web contract", () => {
    const content = readFileSync(join(process.cwd(), BUTTON), "utf8");

    expect(content).toContain('"primary"');
    expect(content).toContain('"secondary"');
    expect(content).toContain('"ghost"');
  });

  it("never drops below a touch target of 44 points", () => {
    const content = readFileSync(join(process.cwd(), BUTTON), "utf8");

    expect(content).toContain("minHeight: 44");
  });

  it("renders the shared button on the screens that carry an action", () => {
    for (const source of SCREENS) {
      const content = readFileSync(join(process.cwd(), source), "utf8");

      expect(content, source).toContain("from \"@/components/button\"");
    }
  });
});

/**
 * The accent rule of section 3.2 of the specification.
 *
 * The accent marks exactly one action per screen. It is never a large
 * background and never two actions at the same time.
 */
describe("the accent of the coach home", () => {
  it("marks only the button that starts the session", () => {
    const content = readFileSync(
      join(
        process.cwd(),
        "src/features/coach/screens/coach-home-screen.tsx",
      ),
      "utf8",
    );

    // The badge of the readiness reads the brand, never the accent.
    expect(content).toContain(
      'style={[styles.readinessBadgeText, { color: badgeColor }]}',
    );
    expect(content).toContain("? colors.brand");

    // The one action of the screen wears the accent.
    expect(content).toContain('variant="accent"');
  });
});
