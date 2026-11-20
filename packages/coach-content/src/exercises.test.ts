import { describe, expect, it } from "vitest";

import { EXERCISE_PROFILES, SUPPORTED_EXERCISE_IDS } from "./exercises";
import { FEEDBACK_MESSAGES, feedbackMessage, formatMessage } from "./copy";

describe("the exercise profiles", () => {
  it("gives every hold a reference inside a reachable range", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      const profile = EXERCISE_PROFILES[exerciseId];

      if (!profile.hold) {
        expect(profile.holdReferenceAngle, exerciseId).toBeUndefined();
        continue;
      }

      expect(profile.holdGoodMax, exerciseId).toBeGreaterThan(0);
    }
  });

  it("has a profile for every supported exercise", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      expect(EXERCISE_PROFILES[exerciseId]).toBeDefined();
    }
  });

  it("versions every profile", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      const profile = EXERCISE_PROFILES[exerciseId];

      expect(profile.version).toMatch(/^[a-z-]+-v\d+$/);
    }
  });

  it("gives every profile a camera angle it can be tracked from", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      const profile = EXERCISE_PROFILES[exerciseId];

      expect(profile.supportedCameraViews).toContain(profile.preferredCameraView);
    }
  });

  it("gives every profile a bottom that is reachable", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      const profile = EXERCISE_PROFILES[exerciseId];

      if (profile.hold) {
        continue;
      }

      expect(profile.bottomAngle).not.toBe(profile.startAngle);
    }
  });

  it("gives every form rule a cooldown and a hold duration", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      const profile = EXERCISE_PROFILES[exerciseId];

      for (const rule of profile.formRules) {
        expect(rule.holdDurationMs).toBeGreaterThan(0);
        expect(rule.cooldownMs).toBeGreaterThan(0);
        expect(rule.exerciseId).toBe(exerciseId);
      }
    }
  });
});

describe("the spoken messages", () => {
  it("has a message for every form rule of every exercise", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      const profile = EXERCISE_PROFILES[exerciseId];

      for (const rule of profile.formRules) {
        expect(FEEDBACK_MESSAGES[rule.id]).toBeDefined();
      }
    }
  });

  it("speaks Vietnamese and English", () => {
    expect(feedbackMessage("squat_excessive_lean", "vi")).toBe(
      "Giữ ngực hướng lên.",
    );
    expect(feedbackMessage("squat_excessive_lean", "en")).toBe(
      "Keep your chest up.",
    );
  });

  it("falls back to a generic message for an unknown rule", () => {
    expect(feedbackMessage("unknown_rule", "en")).not.toBe("");
  });

  it("replaces the placeholders of a message", () => {
    const message = FEEDBACK_MESSAGES["coach_rest"]!["en"]!;

    expect(formatMessage(message, { seconds: 60 })).toBe("Rest for 60 seconds.");
  });

  it("leaves an unknown placeholder in place", () => {
    expect(formatMessage("Rest for {seconds}.", {})).toBe(
      "Rest for {seconds}.",
    );
  });
});
