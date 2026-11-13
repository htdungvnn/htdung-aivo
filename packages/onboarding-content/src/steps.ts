import type { OnboardingStep } from "@aivo/types";
import { ONBOARDING_STEPS } from "@aivo/validation";

/**
 * The onboarding steps of the AIVO clients.
 *
 * The order matches the shared `ONBOARDING_STEPS` of the validation package,
 * so the progress indicator means the same thing on the Web and on Mobile.
 */
export const STEPS: readonly OnboardingStep[] = ONBOARDING_STEPS;

/** The steps that are shown as a progress step, without the welcome screen. */
export const QUESTION_STEPS: readonly OnboardingStep[] =
  ONBOARDING_STEPS.filter((step) => step !== "WELCOME");

/**
 * The index of a step in the question flow.
 *
 * @returns The zero based index, or `-1` for the welcome screen.
 */
export function stepIndex(step: OnboardingStep): number {
  return QUESTION_STEPS.indexOf(step);
}

/**
 * The number of the step shown in the progress indicator.
 *
 * @returns The one based number, or `0` for the welcome screen.
 */
export function stepNumber(step: OnboardingStep): number {
  const index = stepIndex(step);
  return index < 0 ? 0 : index + 1;
}

/**
 * The total number of steps of the flow.
 */
export const TOTAL_STEPS = QUESTION_STEPS.length;

/**
 * The step that follows the given one.
 */
export function nextStep(step: OnboardingStep): OnboardingStep {
  const index = stepIndex(step);
  if (index < 0) {
    return QUESTION_STEPS[0] ?? "PRIMARY_GOAL";
  }
  return (
    QUESTION_STEPS[Math.min(index + 1, QUESTION_STEPS.length - 1)] ?? "REVIEW"
  );
}

/**
 * The step that precedes the given one.
 *
 * @returns The previous step, or `null` when the flow has no back step.
 */
export function previousStep(step: OnboardingStep): OnboardingStep | null {
  const index = stepIndex(step);
  if (index <= 0) {
    return null;
  }
  return QUESTION_STEPS[index - 1] ?? null;
}
