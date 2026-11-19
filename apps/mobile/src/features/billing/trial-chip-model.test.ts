import { describe, expect, it } from "vitest";

import type { TrialState } from "@aivo/types";

import { trialChipModel } from "./trial-chip-model";

const base: TrialState = {
  eligible: false,
  active: true,
  startedAt: null,
  endsAt: null,
  daysRemaining: 5,
  trialDays: 7,
};

describe("the trial chip model", () => {
  it("shows the days left of a running trial", () => {
    expect(trialChipModel(base)).toEqual({ days: 5, urgent: false });
  });

  it("is urgent in the last two days", () => {
    expect(trialChipModel({ ...base, daysRemaining: 2 })?.urgent).toBe(true);
    expect(trialChipModel({ ...base, daysRemaining: 3 })?.urgent).toBe(false);
  });

  it("shows nothing without a running trial or a read", () => {
    expect(trialChipModel(null)).toBeNull();
    expect(trialChipModel({ ...base, active: false })).toBeNull();
    expect(trialChipModel({ ...base, daysRemaining: null })).toBeNull();
  });
});
