"use client";

import type { OnboardingStep } from "@aivo/types";

import { stepNumber, TOTAL_STEPS } from "@aivo/onboarding-content";

/**
 * The progress indicator.
 *
 * A bar is used instead of a list of step names: the user needs to know where
 * they are and that the flow ends, not what comes three screens later.
 */
export function OnboardingProgress({ step }: { step: OnboardingStep }) {
  const current = stepNumber(step);
  const percentage = Math.round((current / TOTAL_STEPS) * 100);

  return (
    <div className="flex items-center gap-4">
      <div
        aria-label={`Step ${current} of ${TOTAL_STEPS}`}
        aria-valuemax={TOTAL_STEPS}
        aria-valuemin={0}
        aria-valuenow={current}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-forest transition-[width] duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="shrink-0 text-sm font-medium text-muted">
        Step {current} of {TOTAL_STEPS}
      </p>
    </div>
  );
}
