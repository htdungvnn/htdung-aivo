import { describe, expect, it } from "vitest";

import {
  advanceTo,
  backTo,
  continueTarget,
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
      fixingFromReview: false,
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

describe("fixing the answers from the review", () => {
  const complete = {
    primaryGoal: "LOSE_FAT",
    units: "METRIC",
    age: 30,
    physiologicalProfile: "MALE",
    heightCm: 170,
    weightKg: 70,
    activityLevel: "ACTIVE",
    trainingExperience: "BEGINNER",
    workoutDaysPerWeek: 3,
  } as const;

  const reviewState = (): OnboardingFlowState =>
    onboardingFlowReducer(
      { ...INITIAL_ONBOARDING_FLOW_STATE, step: "REVIEW" },
      { type: "step", step: "BASIC_PROFILE" },
    );

  it("remembers that the user left the review to fix an answer", () => {
    expect(reviewState().fixingFromReview).toBe(true);
  });

  it("does not mark a normal move as a fix", () => {
    const state = onboardingFlowReducer(
      { ...INITIAL_ONBOARDING_FLOW_STATE, step: "BODY_PROFILE" },
      { type: "step", step: "ACTIVITY_LEVEL" },
    );

    expect(state.fixingFromReview).toBe(false);
  });

  it("keeps the mark while the user moves between steps", () => {
    const state = onboardingFlowReducer(reviewState(), {
      type: "step",
      step: "PRIMARY_GOAL",
    });

    expect(state.fixingFromReview).toBe(true);
  });

  it("clears the mark when the review is reached again", () => {
    const state = onboardingFlowReducer(reviewState(), {
      type: "saved",
      profile: complete,
      step: "REVIEW",
    });

    expect(state.fixingFromReview).toBe(false);
  });

  it("clears the mark when the state is loaded", () => {
    const state = onboardingFlowReducer(reviewState(), {
      type: "loaded",
      profile: {},
      step: "PRIMARY_GOAL",
    });

    expect(state.fixingFromReview).toBe(false);
  });

  it("continues with the next missing step, not the next step", () => {
    const { heightCm: _h, weightKg: _w, ...answers } = complete;
    const state = { ...reviewState(), step: "BASIC_PROFILE" as const };

    expect(continueTarget(state, answers)).toBe("BODY_PROFILE");
  });

  it("skips the steps that are already answered", () => {
    const { activityLevel: _a, ...answers } = complete;
    const state = { ...reviewState(), step: "BASIC_PROFILE" as const };

    expect(continueTarget(state, answers)).toBe("ACTIVITY_LEVEL");
  });

  it("goes back to the review when nothing is missing", () => {
    const state = { ...reviewState(), step: "BASIC_PROFILE" as const };

    expect(continueTarget(state, complete)).toBe("REVIEW");
  });

  it("follows the sequence when the user did not come from the review", () => {
    const state = {
      ...INITIAL_ONBOARDING_FLOW_STATE,
      step: "PRIMARY_GOAL" as const,
    };

    expect(continueTarget(state, {})).toBe("BASIC_PROFILE");
  });
});
