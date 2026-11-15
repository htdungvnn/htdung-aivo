import { describe, expect, it } from "vitest";

import {
  BOTTOM_NAVIGATION_MAX_WIDTH,
  DESTINATION_METADATA,
  PRIMARY_DESTINATIONS,
  RAIL_NAVIGATION_MAX_WIDTH,
  resolveDestination,
  resolveDestinationOrHome,
  resolveSurface,
} from "./destinations";

describe("the primary destinations", () => {
  it("are the six destinations of the specification, in order", () => {
    expect(PRIMARY_DESTINATIONS).toEqual([
      "home",
      "plan",
      "coach",
      "meals",
      "progress",
      "profile",
    ]);
  });

  it("carry a label, a question and a route", () => {
    for (const destination of PRIMARY_DESTINATIONS) {
      const metadata = DESTINATION_METADATA[destination];

      expect(metadata.id).toBe(destination);
      expect(metadata.labelKey).toMatch(/^navigation\./);
      expect(metadata.questionKey).toMatch(/^navigation\.question\./);
      expect(metadata.href.startsWith(`/${destination}`)).toBe(true);
    }
  });

  it("use the AIVO mark for the coach instead of a generic robot", () => {
    expect(DESTINATION_METADATA.coach.usesBrandMark).toBe(true);
    expect(DESTINATION_METADATA.home.usesBrandMark).toBe(false);
  });
});

describe("resolveDestination", () => {
  it("resolves the destination that owns a path", () => {
    expect(resolveDestination("/home")).toBe("home");
    expect(resolveDestination("/plan/nutrition")).toBe("plan");
    expect(resolveDestination("/coach")).toBe("coach");
    expect(resolveDestination("/meals")).toBe("meals");
    expect(resolveDestination("/progress/analysis")).toBe("progress");
    expect(resolveDestination("/profile/privacy")).toBe("profile");
  });

  it("ignores a trailing slash, a query and a hash", () => {
    expect(resolveDestination("/plan/")).toBe("plan");
    expect(resolveDestination("/plan?tab=nutrition")).toBe("plan");
    expect(resolveDestination("/plan#top")).toBe("plan");
  });

  it("returns null for a path outside the app", () => {
    expect(resolveDestination("/login")).toBeNull();
    expect(resolveDestination("/onboarding")).toBeNull();
    expect(resolveDestination("/")).toBeNull();
    expect(resolveDestination("")).toBeNull();
    expect(resolveDestination(null)).toBeNull();
  });
});

describe("resolveDestinationOrHome", () => {
  it("falls back to Home for a path outside the app", () => {
    expect(resolveDestinationOrHome("/login")).toBe("home");
    expect(resolveDestinationOrHome(undefined)).toBe("home");
  });

  it("keeps the destination of a path inside the app", () => {
    expect(resolveDestinationOrHome("/progress/streak")).toBe("progress");
  });
});

describe("resolveSurface", () => {
  it("uses the bottom navigation on a phone", () => {
    expect(resolveSurface(320)).toBe("bottom");
    expect(resolveSurface(BOTTOM_NAVIGATION_MAX_WIDTH - 1)).toBe("bottom");
  });

  it("uses the rail on a tablet", () => {
    expect(resolveSurface(BOTTOM_NAVIGATION_MAX_WIDTH)).toBe("rail");
    expect(resolveSurface(RAIL_NAVIGATION_MAX_WIDTH - 1)).toBe("rail");
  });

  it("uses the sidebar on a desktop", () => {
    expect(resolveSurface(RAIL_NAVIGATION_MAX_WIDTH)).toBe("sidebar");
    expect(resolveSurface(1920)).toBe("sidebar");
  });
});