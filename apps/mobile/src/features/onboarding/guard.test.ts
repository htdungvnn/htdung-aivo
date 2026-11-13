import { describe, expect, it } from "vitest";

import type { OnboardingStateResponse } from "@aivo/types";

import { resolveOnboardingGuard } from "./guard";

/**
 * A server owned onboarding state.
 */
function state(
  overrides: Partial<OnboardingStateResponse> = {},
): OnboardingStateResponse {
  return {
    status: "NOT_STARTED",
    currentStep: "WELCOME",
    profile: {},
    dismissed: false,
    completedAt: null,
    ...overrides,
  };
}

describe("resolveOnboardingGuard", () => {
  it("sends an unauthenticated user to the sign-in area", () => {
    const result = resolveOnboardingGuard({
      isAuthenticated: false,
      state: null,
      loadState: "ready",
    });

    expect(result.canShowApp).toBe(false);
    expect(result.needsOnboarding).toBe(false);
    expect(result.isResolved).toBe(true);
  });

  it("waits for the onboarding state before it decides", () => {
    const result = resolveOnboardingGuard({
      isAuthenticated: true,
      state: null,
      loadState: "loading",
    });

    expect(result.canShowApp).toBe(false);
    expect(result.needsOnboarding).toBe(false);
    expect(result.isResolved).toBe(false);
  });

  it("sends a new user into the onboarding", () => {
    const result = resolveOnboardingGuard({
      isAuthenticated: true,
      state: state(),
      loadState: "ready",
    });

    expect(result.canShowApp).toBe(false);
    expect(result.needsOnboarding).toBe(true);
  });

  it("sends a user with a saved draft back into the onboarding", () => {
    const result = resolveOnboardingGuard({
      isAuthenticated: true,
      state: state({ status: "IN_PROGRESS", currentStep: "BODY_PROFILE" }),
      loadState: "ready",
    });

    expect(result.needsOnboarding).toBe(true);
  });

  it("lets a user who dismissed the onboarding use the app", () => {
    const result = resolveOnboardingGuard({
      isAuthenticated: true,
      state: state({ status: "IN_PROGRESS", dismissed: true }),
      loadState: "ready",
    });

    expect(result.canShowApp).toBe(true);
    expect(result.needsOnboarding).toBe(false);
  });

  it("sends a user who completed the onboarding to the app", () => {
    const result = resolveOnboardingGuard({
      isAuthenticated: true,
      state: state({
        status: "COMPLETED",
        completedAt: "2026-11-12T00:00:00.000Z",
      }),
      loadState: "ready",
    });

    expect(result.canShowApp).toBe(true);
    expect(result.needsOnboarding).toBe(false);
  });

  it("keeps the app reachable when the lookup failed", () => {
    const result = resolveOnboardingGuard({
      isAuthenticated: true,
      state: null,
      loadState: "error",
    });

    expect(result.canShowApp).toBe(true);
    expect(result.needsOnboarding).toBe(false);
  });
});
