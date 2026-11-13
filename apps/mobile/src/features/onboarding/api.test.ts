import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  completeOnboarding,
  dismissOnboarding,
  getOnboardingState,
  OnboardingApiError,
  saveOnboardingDraft,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("onboarding api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("reads the onboarding state with the bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        status: "IN_PROGRESS",
        currentStep: "PRIMARY_GOAL",
        profile: { primaryGoal: "LOSE_FAT" },
        dismissed: false,
        completedAt: null,
      }),
    );

    const state = await getOnboardingState("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/onboarding");
    expect(init.headers.authorization).toBe("Bearer session-token");
    expect(state.currentStep).toBe("PRIMARY_GOAL");
  });

  it("saves the draft with the current step", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        status: "IN_PROGRESS",
        currentStep: "BODY_PROFILE",
        profile: { primaryGoal: "LOSE_FAT" },
        dismissed: false,
        completedAt: null,
      }),
    );

    await saveOnboardingDraft(
      "session-token",
      { primaryGoal: "LOSE_FAT" },
      "BODY_PROFILE",
    );

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/onboarding");
    expect(init.method).toBe("PUT");
    expect(init.headers.authorization).toBe("Bearer session-token");
    expect(JSON.parse(init.body)).toEqual({
      profile: { primaryGoal: "LOSE_FAT" },
      currentStep: "BODY_PROFILE",
    });
  });

  it("dismisses the onboarding without losing the answers", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        status: "IN_PROGRESS",
        currentStep: "BODY_PROFILE",
        profile: { primaryGoal: "LOSE_FAT" },
        dismissed: true,
        completedAt: null,
      }),
    );

    const state = await dismissOnboarding("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/onboarding/dismiss");
    expect(init.method).toBe("POST");
    expect(state.dismissed).toBe(true);
  });

  it("completes the onboarding and returns the initial plan", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        status: "COMPLETED",
        plan: {
          goal: "LOSE_FAT",
          workoutsPerWeek: 3,
          averageSessionMinutes: 45,
          dailySteps: 7500,
          nutrition: null,
          createdAt: "2026-11-12T00:00:00.000Z",
        },
      }),
    );

    const result = await completeOnboarding("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/onboarding/complete");
    expect(init.method).toBe("POST");
    expect(result.plan.workoutsPerWeek).toBe(3);
  });

  it("maps a public error code from the API", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "ONBOARDING_INCOMPLETE",
            message: "Some answers are still missing.",
          },
        },
        400,
      ),
    );

    await expect(completeOnboarding("session-token")).rejects.toMatchObject({
      name: "OnboardingApiError",
      code: "ONBOARDING_INCOMPLETE",
      message: "Some answers are still missing.",
    });
  });

  it("never leaks an internal error to the caller", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("<html>SQLITE_ERROR: no such table</html>", {
        status: 500,
        headers: { "content-type": "text/html" },
      }),
    );

    const error = await getOnboardingState("session-token").catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(OnboardingApiError);
    expect((error as OnboardingApiError).code).toBe(
      "ONBOARDING_INTERNAL_ERROR",
    );
    expect((error as OnboardingApiError).message).not.toContain("SQLITE");
  });
});
