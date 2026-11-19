import type { TrialState } from "@aivo/types";

/** From this many days left the chip asks for attention. */
export const TRIAL_URGENT_DAYS = 2;

/** What the trial chip of the Home page shows. */
export type TrialChipModel = { days: number; urgent: boolean };

/**
 * Decide what the trial chip shows.
 *
 * Only a running trial has a chip; any other state, or a missing read,
 * shows nothing.
 */
export function trialChipModel(trial: TrialState | null): TrialChipModel | null {
  if (!trial || !trial.active || trial.daysRemaining === null) {
    return null;
  }

  const days = Math.max(0, trial.daysRemaining);

  return { days, urgent: days <= TRIAL_URGENT_DAYS };
}
