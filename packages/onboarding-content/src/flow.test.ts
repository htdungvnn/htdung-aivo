import { describe, expect, it } from "vitest";

import {
  advanceTo,
  backTo,
  INITIAL_ONBOARDING_FLOW_STATE,
  mergeAnswers,
  onboardingFlowReducer,
  type OnboardingFlowState,
} from "./flow";

describe("onboardingFlowReducer", () => {
  it("starts on the welcome screen with an empty profile", () => {
    expect(INITIAL_ONBOARDING_FLOW_STATE).toEqual({
      loadState: "loading",
      profile: {},
      draft: {},
      step: "WELCOME",
      isBusy: false,
    });
  });

  it("mirrors the server state when it is loaded", () => {
    const state = onboardingFlowReducer(INITIAL_ONBOARDING_FLOW_STATE, {
      type: "loaded",
      profile: { primaryGoal: "LOSE_FAT", age: 30 },
      step: "PRIMARY_GOAL",
    });

    expect(state.loadState).toBe("ready");
    expect(state.profile).toEqual({ primaryGoal: "LOSE_FAT", age: 30 });
    expect(state.draft).toEqual(state.profile);
    expect(state.step).toBe("PRIMARY_GOAL");
    expect(state.isBusy).toBe(false);
  });

  it("reports a failed load without losing the answers", () => {
    const loaded = onboardingFlowReducer(INITIAL_ONBOARDING_FLOW_STATE, {
      type: "loaded",
      profile: { age: 30 },
      step: "BASIC_PROFILE",
    });

    const state = onboardingFlowReducer(loaded, { type: "failed" });

    expect(state.loadState).toBe("error");
    expect(state.isBusy).toBe(false);
    expect(state.profile).toEqual({ age: 30 });
  });

  it("keeps the unsaved answers in the draft", () => {
    const loaded = onboardingFlowReducer(INITIAL_ONBOARDING_FLOW_STATE, {
      type: "loaded",
      profile: { age: 30 },
      step: "BASIC_PROFILE",
    });

    const state = onboardingFlowReducer(loaded, {
      type: "updated",
      answers: { heightCm: 172 },
    });

    expect(state.draft).toEqual({ age: 30, heightCm: 172 });
    expect(state.profile).toEqual({ age: 30 });
  });

  it("moves to a step without saving", () => {
    const state = onboardingFlowReducer(INITIAL_ONBOARDING_FLOW_STATE, {
      type: "step",
      step: "ACTIVITY_LEVEL",
    });

    expect(state.step).toBe("ACTIVITY_LEVEL");
    expect(state.isBusy).toBe(false);
  });

  it("flags a request in flight", () => {
    const state = onboardingFlowReducer(INITIAL_ONBOARDING_FLOW_STATE, {
      type: "busy",
    });

    expect(state.isBusy).toBe(true);
  });

  it("replaces the profile and the draft when the answers are saved", () => {
    const updated = onboardingFlowReducer(INITIAL_ONBOARDING_FLOW_STATE, {
      type: "updated",
      answers: { heightCm: 172 },
    });

    const state = onboardingFlowReducer(updated, {
      type: "saved",
      profile: { age: 30, heightCm: 172 },
      step: "BODY_PROFILE",
    });

    expect(state.profile).toEqual({ age: 30, heightCm: 172 });
    expect(state.draft).toEqual(state.profile);
    expect(state.step).toBe("BODY_PROFILE");
    expect(state.isBusy).toBe(false);
  });

  it("clears the busy flag when a request settles", () => {
    const busy = onboardingFlowReducer(INITIAL_ONBOARDING_FLOW_STATE, {
      type: "busy",
    });

    const state = onboardingFlowReducer(busy, { type: "settled" });

    expect(state.isBusy).toBe(false);
  });

  it("never mutates the previous state", () => {
    const previous: OnboardingFlowState = {
      ...INITIAL_ONBOARDING_FLOW_STATE,
      draft: { age: 30 },
    };
    const snapshot = structuredClone(previous);

    onboardingFlowReducer(previous, {
      type: "updated",
      answers: { heightCm: 172 },
    });

    expect(previous).toEqual(snapshot);
  });
});

describe("mergeAnswers", () => {
  it("merges the draft over the stored profile", () => {
    expect(
      mergeAnswers({ age: 30, primaryGoal: "LOSE_FAT" }, { age: 31 }),
    ).toEqual({ age: 31, primaryGoal: "LOSE_FAT" });
  });

  it("keeps the stored answer when the draft does not carry it", () => {
    expect(mergeAnswers({ age: 30 }, {})).toEqual({ age: 30 });
  });
});

describe("advanceTo and backTo", () => {
  it("advances to the next question", () => {
    expect(advanceTo("PRIMARY_GOAL")).toBe("BASIC_PROFILE");
  });

  it("goes back to the previous question", () => {
    expect(backTo("BASIC_PROFILE")).toBe("PRIMARY_GOAL");
  });

  it("has no back step on the first question", () => {
    expect(backTo("PRIMARY_GOAL")).toBeNull();
  });

  it("has no back step on the welcome screen", () => {
    expect(backTo("WELCOME")).toBeNull();
  });
});
