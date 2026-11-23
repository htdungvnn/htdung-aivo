import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { FLOATING_DESTINATIONS } from "./floating-destinations";

/**
 * The floating navigation of the app.
 *
 * The bar carries the five destinations of the app and hides itself when the
 * screen is quiet. It replaces the native bar of the tabs, so the two must
 * never disagree about the destinations or about the order of the
 * destinations.
 */
const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("the floating navigation", () => {
  it("carries the five destinations of the app, in the order of the native bar", () => {
    const tabs = read("src/components/app-tabs.tsx");
    const triggers = [
      ...tabs.matchAll(/<NativeTabs\.Trigger name="([^"]+)"/g),
    ].map((match) => match[1]);

    expect(FLOATING_DESTINATIONS.map((destination) => destination.id)).toEqual(
      triggers,
    );
  });

  it("leads every destination to the route of the tab", () => {
    expect(
      FLOATING_DESTINATIONS.map((destination) => destination.href),
    ).toEqual(["/home", "/plan", "/coach", "/meals", "/profile"]);
  });

  it("hides the native bar of the tabs, so only one navigation is on the screen", () => {
    const tabs = read("src/components/app-tabs.tsx");

    expect(tabs).toContain("hidden");
  });

  it("hides itself after a moment of quiet", () => {
    const bar = read("src/components/floating-tab-bar.tsx");

    expect(bar).toContain("FLOATING_BAR_IDLE_DELAY = 3500");
  });

  it("comes back on a touch of the screen", () => {
    const layout = read("src/app/(tabs)/_layout.tsx");

    expect(layout).toContain("onTouchStart={wake}");
    expect(layout).toContain("onTouchMove={wake}");
  });

  it("stops catching touches once it is out of sight", () => {
    const bar = read("src/components/floating-tab-bar.tsx");

    // An invisible bar that still catches touches steals the taps of the
    // content behind it, and the user never sees why the screen moved.
    expect(bar).toContain("pointerEvents={hidden || !isVisible");
    expect(bar).toContain("useAnimatedReaction");
    expect(bar).toContain("runOnJS(setIsVisible)(visible)");
  });

  it("does not exist on the web, where the tabs of the router are the navigation", () => {
    const web = read("src/components/floating-tab-bar.web.tsx");

    expect(web).toContain("return null");
  });
});
