import { describe, expect, it } from "vitest";

import { buildNavigationEvent } from "./events";

describe("buildNavigationEvent", () => {
  it("keeps the properties of the specification", () => {
    const event = buildNavigationEvent("navigation_tab_opened", {
      destination: "progress",
      source: "bottom_navigation",
    });

    expect(event.name).toBe("navigation_tab_opened");
    expect(event.properties).toEqual({
      destination: "progress",
      source: "bottom_navigation",
    });
  });

  it("drops a key that is not a navigation concern", () => {
    const event = buildNavigationEvent("screen_viewed", {
      destination: "home",
      weightKg: 72.4,
      calories: 2100,
    });

    expect(event.properties).toEqual({ destination: "home" });
    expect(JSON.stringify(event)).not.toContain("72.4");
    expect(JSON.stringify(event)).not.toContain("2100");
  });

  it("drops an unknown destination", () => {
    const event = buildNavigationEvent("navigation_tab_opened", {
      destination: "reports",
    });

    expect(event.properties.destination).toBeUndefined();
  });

  it("drops an unknown source", () => {
    const event = buildNavigationEvent("navigation_tab_opened", {
      source: "somewhere-else",
    });

    expect(event.properties.source).toBeUndefined();
  });

  it("drops a route that is not a path", () => {
    const event = buildNavigationEvent("screen_viewed", {
      route: "not-a-path",
    });

    expect(event.properties.route).toBeUndefined();
  });

  it("keeps a route that is a path", () => {
    const event = buildNavigationEvent("screen_viewed", {
      route: "/progress/streak",
    });

    expect(event.properties.route).toBe("/progress/streak");
  });

  it("drops an unknown action", () => {
    const event = buildNavigationEvent("quick_action_selected", {
      action: "brew_coffee",
    });

    expect(event.properties.action).toBeUndefined();
  });

  it("keeps a known action", () => {
    const event = buildNavigationEvent("quick_action_selected", {
      action: "log_food",
    });

    expect(event.properties.action).toBe("log_food");
  });

  it("keeps the surface of the navigation", () => {
    const event = buildNavigationEvent("navigation_tab_opened", {
      surface: "sidebar",
    });

    expect(event.properties.surface).toBe("sidebar");
  });
});