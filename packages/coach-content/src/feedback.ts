/**
 * The feedback arbitration.
 *
 * The coach does not speak every detected issue. The rules produce events,
 * and the arbitrator picks the single event that is spoken next.
 *
 * A correction is never triggered by one frame: the violation must have
 * lasted long enough, the pose must be confident enough and the same rule
 * must not be in its cooldown.
 */

import type { FormSeverity } from "@aivo/types";

/** The feedback the arbitrator can pick. */
export type FeedbackCandidate = {
  ruleId: string;
  severity: FormSeverity;
  priority: "STOP" | "CRITICAL" | "FORM" | "RANGE" | "TEMPO";
  measuredValue: number | null;
};

/**
 * The order of the priorities.
 *
 * The lower the number, the more important the feedback is: a safety issue
 * always wins over a range of motion note.
 */
const PRIORITY_ORDER: Record<FeedbackCandidate["priority"], number> = {
  STOP: 0,
  CRITICAL: 1,
  FORM: 2,
  RANGE: 3,
  TEMPO: 4,
};

/**
 * The cooldown of a feedback kind, in milliseconds.
 *
 * The cooldowns keep the coach from repeating itself. A critical issue comes
 * back sooner than a motivational note, because the user may have corrected
 * it already.
 */
export const FEEDBACK_COOLDOWNS: Record<
  "critical" | "form" | "range" | "tempo" | "motivation",
  number
> = {
  critical: 3_000,
  form: 5_000,
  range: 5_000,
  tempo: 6_000,
  motivation: 20_000,
};

/**
 * The cooldown of a feedback event, in milliseconds.
 */
export function cooldownFor(event: FeedbackCandidate): number {
  switch (event.priority) {
    case "STOP":
    case "CRITICAL":
      return FEEDBACK_COOLDOWNS.critical;
    case "FORM":
      return FEEDBACK_COOLDOWNS.form;
    case "RANGE":
      return FEEDBACK_COOLDOWNS.range;
    case "TEMPO":
      return FEEDBACK_COOLDOWNS.tempo;
  }
}

/**
 * Pick the event that is spoken next.
 *
 * @param candidates The events the rules produced.
 * @returns The most important event, or `null` when there is none.
 */
export function arbitrateFeedback(
  candidates: FeedbackCandidate[],
): FeedbackCandidate | null {
  if (candidates.length === 0) {
    return null;
  }

  return candidates.reduce((best, candidate) =>
    PRIORITY_ORDER[candidate.priority] < PRIORITY_ORDER[best.priority]
      ? candidate
      : best,
  );
}

/**
 * The state of the cooldowns of the coach.
 */
export type CooldownState = {
  /** Check whether the rule is in its cooldown. */
  isActive(ruleId: string, timestampMs: number): boolean;
  /** Start the cooldown of a rule. */
  start(ruleId: string, timestampMs: number, durationMs: number): void;
  /** Forget every cooldown. */
  reset(): void;
};

/**
 * Create the cooldown state of the coach.
 */
export function createCooldownState(): CooldownState {
  const until = new Map<string, number>();

  return {
    isActive(ruleId: string, timestampMs: number): boolean {
      return (until.get(ruleId) ?? 0) > timestampMs;
    },
    start(ruleId: string, timestampMs: number, durationMs: number): void {
      until.set(ruleId, timestampMs + durationMs);
    },
    reset(): void {
      until.clear();
    },
  };
}
