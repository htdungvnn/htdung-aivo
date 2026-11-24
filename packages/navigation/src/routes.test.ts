import { describe, expect, it } from "vitest";

import {
  NAVIGATION_ROUTES,
  buildNavigationPath,
  matchRoute,
  placeholderRoutes,
  resolveNavigationRoute,
} from "./routes";

describe("matchRoute", () => {
  it("matches a static pattern", () => {
    expect(matchRoute("/plan", "/plan")).toEqual({});
    expect(matchRoute("/plan", "/coach")).toBeNull();
  });

  it("captures a named parameter", () => {
    expect(matchRoute("/plan/workout/:workoutId", "/plan/workout/abc")).toEqual({
      workoutId: "abc",
    });
  });

  it("does not let a parameter swallow a segment", () => {
    expect(
      matchRoute("/plan/workout/:workoutId/start", "/plan/workout/abc/start"),
    ).toEqual({ workoutId: "abc" });
    expect(
      matchRoute("/plan/workout/:workoutId/start", "/plan/workout/abc"),
    ).toBeNull();
  });

  it("ignores a trailing slash", () => {
    expect(matchRoute("/plan", "/plan/")).toEqual({});
  });
});

describe("resolveNavigationRoute", () => {
  it("resolves a route of the tree", () => {
    const resolved = resolveNavigationRoute("/plan/nutrition");

    expect(resolved?.route.pattern).toBe("/plan/nutrition");
    expect(resolved?.route.destination).toBe("plan");
    expect(resolved?.route.placeholder).toBe(false);
  });

  it("resolves the parameters of a deep link", () => {
    const resolved = resolveNavigationRoute(
      "/progress/reports/weekly/report-42",
    );

    expect(resolved?.route.pattern).toBe("/progress/reports/weekly/:reportId");
    expect(resolved?.params).toEqual({ reportId: "report-42" });
  });

  it("returns null for a path outside the tree", () => {
    expect(resolveNavigationRoute("/login")).toBeNull();
    expect(resolveNavigationRoute(null)).toBeNull();
  });
});

describe("the route tree", () => {
  it("gives every route a destination", () => {
    for (const route of NAVIGATION_ROUTES) {
      expect(route.pattern.startsWith("/")).toBe(true);
      expect(route.destination).toBeTruthy();
    }
  });

  it("keeps the implemented screens out of the placeholder list", () => {
    const placeholders = placeholderRoutes().map((route) => route.pattern);

    // The session by camera is still to come on the Web.
    expect(placeholders).toContain("/plan/workout");
    // The missions are a real screen, and the former goals, records and
    // achievements redirect.
    expect(placeholders).not.toContain("/plan/missions");
    expect(placeholders).not.toContain("/home/missions");
    expect(placeholders).not.toContain("/progress/goals");
    expect(placeholders).not.toContain("/progress/records");
    expect(placeholders).not.toContain("/progress/achievements");
    expect(placeholders).not.toContain("/progress/streak");
    expect(placeholders).not.toContain("/home/streak");
    expect(placeholders).not.toContain("/progress/analysis/:dimension");
    expect(placeholders).not.toContain("/plan/nutrition");
    expect(placeholders).not.toContain("/plan/nutrition/meal-plan");
    expect(placeholders).not.toContain("/home");
  });

  it("resolves the meal plan to the Plan destination", () => {
    // The Meals destination links to the meal plan. The plan is a screen of
    // its own, so the path resolves to a route and never to a placeholder.
    const resolved = resolveNavigationRoute("/plan/nutrition/meal-plan");

    expect(resolved?.route.pattern).toBe("/plan/nutrition/meal-plan");
    expect(resolved?.route.destination).toBe("plan");
    expect(resolved?.route.placeholder).toBe(false);
  });

  it("keeps a screen of a destination inside that destination", () => {
    // The workout history, the meal plan of the Meals and the report
    // preferences of the Profile have a route in the destination they are
    // opened from, so opening them never switches the tab.
    expect(resolveNavigationRoute("/plan/workout/history")?.route).toEqual({
      pattern: "/plan/workout/history",
      destination: "plan",
      placeholder: false,
    });
    expect(resolveNavigationRoute("/meals/plan")?.route.destination).toBe("meals");
    expect(
      resolveNavigationRoute("/profile/notifications/report")?.route.destination,
    ).toBe("profile");
  });

  it("has no duplicate pattern", () => {
    const patterns = NAVIGATION_ROUTES.map((route) => route.pattern);

    expect(new Set(patterns).size).toBe(patterns.length);
  });
});

describe("buildNavigationPath", () => {
  it("builds a path from a pattern and its parameters", () => {
    expect(
      buildNavigationPath("/progress/reports/weekly/:reportId", {
        reportId: "report-42",
      }),
    ).toBe("/progress/reports/weekly/report-42");
  });

  it("encodes a parameter", () => {
    expect(
      buildNavigationPath("/plan/workout/:workoutId", { workoutId: "a b" }),
    ).toBe("/plan/workout/a%20b");
  });

  it("keeps a parameter without a value as it is", () => {
    expect(buildNavigationPath("/plan/workout/:workoutId")).toBe(
      "/plan/workout/:workoutId",
    );
  });
});