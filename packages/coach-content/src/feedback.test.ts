import { describe, expect, it } from "vitest";

import {
  arbitrateFeedback,
  createCooldownState,
  cooldownFor,
  FEEDBACK_COOLDOWNS,
} from "./feedback";

describe("the feedback arbitration", () => {
  it("returns nothing when there is no candidate", () => {
    expect(arbitrateFeedback([])).toBeNull();
  });

  it("picks the only candidate", () => {
    const candidate = {
      ruleId: "squat_excessive_lean",
      severity: "WARNING" as const,
      priority: "FORM" as const,
      measuredValue: 60,
    };

    expect(arbitrateFeedback([candidate])).toBe(candidate);
  });

  it("prefers a safety issue over a form issue", () => {
    const stop = {
      ruleId: "stop",
      severity: "STOP" as const,
      priority: "STOP" as const,
      measuredValue: null,
    };
    const form = {
      ruleId: "form",
      severity: "WARNING" as const,
      priority: "FORM" as const,
      measuredValue: null,
    };

    expect(arbitrateFeedback([form, stop])?.ruleId).toBe("stop");
  });

  it("prefers a form issue over a range issue", () => {
    const form = {
      ruleId: "form",
      severity: "WARNING" as const,
      priority: "FORM" as const,
      measuredValue: null,
    };
    const range = {
      ruleId: "range",
      severity: "INFO" as const,
      priority: "RANGE" as const,
      measuredValue: null,
    };

    expect(arbitrateFeedback([range, form])?.ruleId).toBe("form");
  });

  it("prefers a range issue over a tempo issue", () => {
    const range = {
      ruleId: "range",
      severity: "INFO" as const,
      priority: "RANGE" as const,
      measuredValue: null,
    };
    const tempo = {
      ruleId: "tempo",
      severity: "INFO" as const,
      priority: "TEMPO" as const,
      measuredValue: null,
    };

    expect(arbitrateFeedback([tempo, range])?.ruleId).toBe("range");
  });

  it("speaks only one issue at a time", () => {
    const candidates = [
      {
        ruleId: "a",
        severity: "INFO" as const,
        priority: "TEMPO" as const,
        measuredValue: null,
      },
      {
        ruleId: "b",
        severity: "WARNING" as const,
        priority: "FORM" as const,
        measuredValue: null,
      },
      {
        ruleId: "c",
        severity: "STOP" as const,
        priority: "STOP" as const,
        measuredValue: null,
      },
    ];

    expect(arbitrateFeedback(candidates)?.ruleId).toBe("c");
  });
});

describe("the cooldowns", () => {
  it("gives a critical issue a shorter cooldown than a tempo issue", () => {
    expect(FEEDBACK_COOLDOWNS.critical).toBeLessThan(
      FEEDBACK_COOLDOWNS.tempo,
    );
  });

  it("returns the cooldown of a feedback event", () => {
    const event = {
      ruleId: "rule",
      severity: "WARNING" as const,
      priority: "FORM" as const,
      measuredValue: null,
    };

    expect(cooldownFor(event)).toBe(FEEDBACK_COOLDOWNS.form);
  });

  it("keeps a rule quiet until its cooldown expires", () => {
    const state = createCooldownState();

    state.start("rule", 1_000, 5_000);

    expect(state.isActive("rule", 2_000)).toBe(true);
    expect(state.isActive("rule", 7_000)).toBe(false);
  });

  it("forgets every cooldown on reset", () => {
    const state = createCooldownState();

    state.start("rule", 1_000, 5_000);
    state.reset();

    expect(state.isActive("rule", 2_000)).toBe(false);
  });
});
