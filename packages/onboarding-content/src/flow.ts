import type { OnboardingProfile, OnboardingStep } from "@aivo/types";

import { missingAnswers, withShownDefaults } from "./completion";
import { nextStep, previousStep } from "./steps";

/**
 * The state machine of the onboarding flow.
 *
 * The flow is implemented twice: once in the Web app and once in the Mobile
 * app. The two clients must show the same steps in the same order, must
 * answer the same way to a back step and must keep the same answers while
 * the user moves around, so the transitions live here instead of in one of
 * the clients.
 *
 * The machine is pure. It never talks to the API and never reads the clock,
 * so it can be tested without a renderer and without a network. Each client
 * wires it to its own transport: the Web app calls the API with the cookie
 * of the session, the Mobile app calls it with the bearer token.
 */

/** The load state of the flow. */
export type OnboardingLoadState = "loading" | "ready" | "error";

/**
 * The state of the flow.
 */
export type OnboardingFlowState = {
  /** Whether the state is being loaded. */
  loadState: OnboardingLoadState;
  /** The answers the server has stored. */
  profile: OnboardingProfile;
  /** The answers of the current session, including the ones not saved yet. */
  draft: OnboardingProfile;
  /** The step the user is on. */
  step: OnboardingStep;
  /** Whether a request is in flight. */
  isBusy: boolean;
  /**
   * Whether the user left the review to answer a missing question.
   *
   * While it is set, "continue" leads to the next missing answer, and back
   * to the review when none is missing.
   */
  fixingFromReview: boolean;
};

/**
 * The initial state of the flow.
 */
export const INITIAL_ONBOARDING_FLOW_STATE: OnboardingFlowState = {
  loadState: "loading",
  profile: {},
  draft: {},
  step: "WELCOME",
  isBusy: false,
  fixingFromReview: false,
};

/**
 * The events of the flow.
 */
export type OnboardingFlowAction =
  /** The state of the server is being loaded. */
  | { type: "loading" }
  /** The state of the server arrived. */
  | { type: "loaded"; profile: OnboardingProfile; step: OnboardingStep }
  /** The state of the server could not be loaded. */
  | { type: "failed" }
  /** The answers of the current session changed. */
  | { type: "updated"; answers: Partial<OnboardingProfile> }
  /** The user moved to another step without saving. */
  | { type: "step"; step: OnboardingStep }
  /** A request started. */
  | { type: "busy" }
  /** The answers were saved. */
  | { type: "saved"; profile: OnboardingProfile; step: OnboardingStep }
  /** The request failed. */
  | { type: "settled" };

/**
 * The state machine of the flow.
 *
 * The reducer is the only place that decides what the next state is, so the
 * two clients cannot drift apart: they both call it, and they only differ in
 * the transport they use to reach the server.
 */
export function onboardingFlowReducer(
  state: OnboardingFlowState,
  action: OnboardingFlowAction,
): OnboardingFlowState {
  switch (action.type) {
    case "loading":
      return { ...state, loadState: "loading", isBusy: true };

    case "loaded":
      return {
        loadState: "ready",
        profile: action.profile,
        draft: action.profile,
        step: action.step,
        isBusy: false,
        fixingFromReview: false,
      };

    case "failed":
      return { ...state, loadState: "error", isBusy: false };

    case "updated":
      return {
        ...state,
        draft: { ...state.draft, ...action.answers },
      };

    case "step":
      return {
        ...state,
        step: action.step,
        fixingFromReview:
          action.step === "REVIEW"
            ? false
            : state.step === "REVIEW"
              ? true
              : state.fixingFromReview,
      };

    case "busy":
      return { ...state, isBusy: true };

    case "saved":
      return {
        ...state,
        loadState: "ready",
        profile: action.profile,
        draft: action.profile,
        step: action.step,
        isBusy: false,
        fixingFromReview:
          action.step === "REVIEW" ? false : state.fixingFromReview,
      };

    case "settled":
      return { ...state, isBusy: false };
  }
}

/**
 * The answers that are written to the server.
 *
 * The draft is merged over the stored answers, so an answer the user changed
 * is never lost because another answer was saved in between.
 */
export function mergeAnswers(
  profile: OnboardingProfile,
  draft: OnboardingProfile,
): OnboardingProfile {
  return { ...profile, ...draft };
}

/**
 * The step the flow continues with.
 */
export function advanceTo(step: OnboardingStep): OnboardingStep {
  return nextStep(step);
}

/**
 * The step the flow goes back to.
 *
 * @returns The previous step, or `null` when the flow has no back step.
 */
export function backTo(step: OnboardingStep): OnboardingStep | null {
  return previousStep(step);
}

/**
 * The step the "continue" button leads to.
 *
 * The user follows the sequence of the flow. A user who left the review to
 * answer a missing question goes to the next missing answer instead, and
 * back to the review once nothing is missing.
 */
export function continueTarget(
  state: Pick<OnboardingFlowState, "step" | "fixingFromReview">,
  answers: OnboardingProfile,
): OnboardingStep {
  if (!state.fixingFromReview) {
    return advanceTo(state.step);
  }

  const next = missingAnswers(withShownDefaults(answers)).find(
    (answer) => answer.step !== state.step,
  );

  return next ? next.step : "REVIEW";
}
