import { describe, expect, it } from "vitest";

import type { OnboardingStep } from "@aivo/types";

import {
  nextStep,
  previousStep,
  QUESTION_STEPS,
  stepIndex,
  stepNumber,
  TOTAL_STEPS,
} from "./steps";

/**
 * The first and the last question step of the flow.
 */
const FIRST_STEP = QUESTION_STEPS[0] as OnboardingStep;
const LAST_STEP = QUESTION_STEPS[QUESTION_STEPS.length - 1] as OnboardingStep;

describe("onboarding steps", () => {
  it("excludes the welcome screen from the progress steps", () => {
    expect(QUESTION_STEPS).not.toContain("WELCOME");
    expect(TOTAL_STEPS).toBe(QUESTION_STEPS.length);
  });

  it("numbers the welcome screen as zero", () => {
    expect(stepNumber("WELCOME")).toBe(0);
    expect(stepIndex("WELCOME")).toBe(-1);
  });

  it("numbers the question steps from one", () => {
    expect(stepNumber(FIRST_STEP)).toBe(1);
    expect(stepNumber(LAST_STEP)).toBe(TOTAL_STEPS);
  });

  it("moves forward through the flow", () => {
    expect(nextStep("WELCOME")).toBe(FIRST_STEP);
    expect(nextStep(FIRST_STEP)).toBe(QUESTION_STEPS[1]);
  });

  it("stops at the last step", () => {
    expect(nextStep(LAST_STEP)).toBe(LAST_STEP);
  });

  it("moves back through the flow", () => {
    expect(previousStep(QUESTION_STEPS[1] as OnboardingStep)).toBe(FIRST_STEP);
  });

  it("has no back step before the first question", () => {
    expect(previousStep("WELCOME")).toBeNull();
    expect(previousStep(FIRST_STEP)).toBeNull();
  });
});
