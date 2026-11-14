import { describe, expect, it, vi } from "vitest";

import { createFeedbackSpeaker } from "./feedback-speaker";
import type { FeedbackSpeakerDependencies } from "./feedback-speaker";

vi.mock("expo-speech", () => ({
  speak: async () => undefined,
  stop: async () => undefined,
  isSpeakingAsync: async () => false,
}));

vi.mock("expo-haptics", () => ({
  impactAsync: async () => undefined,
  ImpactFeedbackStyle: { Medium: "medium" },
}));

/**
 * The dependencies of the speaker, recorded for the assertions.
 */
function createDependencies() {
  const spoken: string[] = [];
  const vibrations: number[] = [];

  const dependencies: FeedbackSpeakerDependencies = {
    speak: async (text) => {
      spoken.push(text);
    },
    stop: async () => undefined,
    isSpeaking: async () => false,
    vibrate: async () => {
      vibrations.push(1);
    },
  };

  return { dependencies, spoken, vibrations };
}

describe("the feedback speaker", () => {
  it("speaks the message of a rule in Vietnamese", async () => {
    const { dependencies, spoken } = createDependencies();

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: true, rate: 1, locale: "vi" },
      dependencies,
    );

    await speaker.speak("squat_excessive_lean");

    expect(spoken).toEqual(["Giữ ngực hướng lên."]);
  });

  it("speaks the message of a rule in English", async () => {
    const { dependencies, spoken } = createDependencies();

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: true, rate: 1, locale: "en" },
      dependencies,
    );

    await speaker.speak("squat_excessive_lean");

    expect(spoken).toEqual(["Keep your chest up."]);
  });

  it("stays silent when the voice is disabled", async () => {
    const { dependencies, spoken } = createDependencies();

    const speaker = createFeedbackSpeaker(
      { enabled: false, announceReps: true, rate: 1, locale: "vi" },
      dependencies,
    );

    await speaker.speak("squat_excessive_lean");

    expect(spoken).toEqual([]);
  });

  it("announces a repetition", async () => {
    const { dependencies, spoken } = createDependencies();

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: true, rate: 1, locale: "vi" },
      dependencies,
    );

    await speaker.announceRep();

    expect(spoken).toEqual(["Tốt lắm."]);
  });

  it("does not announce a repetition when the user turned it off", async () => {
    const { dependencies, spoken } = createDependencies();

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: false, rate: 1, locale: "vi" },
      dependencies,
    );

    await speaker.announceRep();

    expect(spoken).toEqual([]);
  });

  it("replaces the placeholders of a message", async () => {
    const { dependencies, spoken } = createDependencies();

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: true, rate: 1, locale: "en" },
      dependencies,
    );

    await speaker.speak("coach_rest", { seconds: 60 });

    expect(spoken).toEqual(["Rest for 60 seconds."]);
  });

  it("falls back to the haptic feedback when the voice fails", async () => {
    const { vibrations } = createDependencies();
    const dependencies: FeedbackSpeakerDependencies = {
      speak: async () => {
        throw new Error("The text to speech is not available.");
      },
      stop: async () => undefined,
      isSpeaking: async () => false,
      vibrate: async () => {
        vibrations.push(1);
      },
    };

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: true, rate: 1, locale: "vi" },
      dependencies,
    );

    await speaker.speak("squat_excessive_lean");

    expect(vibrations).toHaveLength(1);
  });

  it("never throws when the speech engine is missing", async () => {
    const dependencies: FeedbackSpeakerDependencies = {
      speak: async () => {
        throw new Error("The text to speech is not available.");
      },
      stop: async () => {
        throw new Error("The text to speech is not available.");
      },
      isSpeaking: async () => {
        throw new Error("The text to speech is not available.");
      },
      vibrate: async () => undefined,
    };

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: true, rate: 1, locale: "vi" },
      dependencies,
    );

    await expect(speaker.stop()).resolves.toBeUndefined();
    await expect(speaker.isAvailable()).resolves.toBe(false);
  });

  it("does not speak an empty message", async () => {
    const { dependencies, spoken } = createDependencies();
    const spy = vi.spyOn(dependencies, "speak");

    const speaker = createFeedbackSpeaker(
      { enabled: true, announceReps: true, rate: 1, locale: "vi" },
      dependencies,
    );

    await speaker.speak("unknown_rule");

    expect(spy).toHaveBeenCalled();
    expect(spoken[0]!.length).toBeGreaterThan(0);
  });
});
