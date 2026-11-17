import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  MOTION,
  flowScreenOptions,
  peerScreenOptions,
  stackScreenOptions,
} from "./motion";

const SRC = resolve(__dirname, "../..");

function read(path: string): string {
  return readFileSync(resolve(SRC, path), "utf8");
}

function layouts(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);

    if (statSync(path).isDirectory()) {
      return layouts(path);
    }

    return entry === "_layout.tsx" ? [path] : [];
  });
}

describe("the motion of the app", () => {
  it("keeps every animation of the interface short", () => {
    // Mobile UI animations stay under 300 ms; the native push of a page
    // keeps the duration of the platform.
    for (const duration of Object.values(MOTION)) {
      expect(duration).toBeGreaterThan(0);
      expect(duration).toBeLessThanOrEqual(300);
    }
  });

  it("pushes a page with the platform transition", () => {
    expect(stackScreenOptions(false)).toEqual({
      headerShown: false,
      animation: "default",
    });
  });

  it("fades a page instead when the user asks for less motion", () => {
    expect(stackScreenOptions(true).animation).toBe("fade");
  });

  it("fades between flows and between peer views, never slides", () => {
    expect(flowScreenOptions().animation).toBe("fade");
    expect(peerScreenOptions().animation).toBe("fade");
    expect(peerScreenOptions().animationDuration).toBeLessThanOrEqual(300);
  });

  it("gives every stack of the app the same options", () => {
    const files = layouts(join(SRC, "app")).filter((file) =>
      readFileSync(file, "utf8").includes("<Stack"),
    );

    expect(files.length).toBeGreaterThan(5);

    for (const file of files) {
      const source = readFileSync(file, "utf8");

      expect(source, file).toMatch(/useStackScreenOptions\(\)/);
      expect(source, file).not.toMatch(/screenOptions=\{\{\s*headerShown: false\s*\}\}/);
    }
  });

  it("switches between the chat and the analysis with a fade", () => {
    const coach = read("app/(tabs)/coach/_layout.tsx");

    expect(coach).toMatch(/name="analysis\/index"[^>]*peerScreenOptions\(\)/);
    expect(coach).not.toMatch(/animation: "none"/);
  });
});

describe("the tabs of a page", () => {
  const tabs = read("components/segmented-tabs.tsx");

  it("slides the selected pill instead of swapping it", () => {
    expect(tabs).toMatch(/useAnimatedStyle/);
    expect(tabs).toMatch(/translateX/);
    expect(tabs).toMatch(/MOTION\.indicator/);
  });

  it("answers a press with a selection haptic", () => {
    expect(tabs).toMatch(/Haptics\.selectionAsync\(\)/);
  });

  it.each([
    // The Plan renders its two views itself.
    ["plan", "app/(tabs)/plan/index.tsx"],
    // The Meals keep the setup in the panel, so the panel fades its content
    // and never mounts itself again, which would forget the setup.
    ["meals", "features/nutrition/components/meal-recommendation-panel.tsx"],
  ])("fades the view of the %s page in when the tab changes", (_, path) => {
    expect(read(path)).toMatch(/<ViewFade key=\{view\}/);
  });

  it("never keys the meal panel itself on the tab", () => {
    expect(read("app/(tabs)/meals/index.tsx")).not.toMatch(
      /<MealRecommendationPanel[^>]*key=/,
    );
  });

  it("fades the views of the Home without mounting the dashboard again", () => {
    // Keying the dashboard itself would read the server again and lose the
    // period, so each view of the dashboard fades on its own.
    const home = read("app/(tabs)/home/index.tsx");
    const dashboard = read("features/dashboard/screens/dashboard-screen.tsx");

    expect(home).not.toMatch(/<ViewFade[^>]*key=\{view\}/);
    expect(dashboard).toMatch(/<ViewFade key="today"/);
    expect(dashboard).toMatch(/<ViewFade key="history"/);
  });

  it.each([
    ["home", "app/(tabs)/home/index.tsx"],
    ["plan", "app/(tabs)/plan/index.tsx"],
    ["coach", "app/(tabs)/coach/index.tsx"],
    ["meals", "app/(tabs)/meals/index.tsx"],
    ["profile", "app/(tabs)/profile/index.tsx"],
  ])("fades the %s destination in when its tab gains focus", (_, path) => {
    expect(read(path)).toMatch(/<FocusFade/);
  });
});
