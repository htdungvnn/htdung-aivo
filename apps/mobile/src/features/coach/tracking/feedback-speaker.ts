import type { CoachLocale } from "@aivo/coach-content";
import { feedbackMessage } from "@aivo/coach-content";
import * as Speech from "expo-speech";
import * as Haptics from "expo-haptics";

import {
  DEFAULT_VOICE_PREFERENCES,
  type VoicePreferences,
} from "./voice-preferences";

/**
 * The speaker of the coach.
 *
 * The messages are stored locally, so the coach speaks even without a network
 * connection. When the text to speech is not available, the speaker falls
 * back to the haptic feedback: the user still gets the correction.
 */

export {
  DEFAULT_VOICE_PREFERENCES,
  type VoicePreferences,
};

/**
 * The speaker of the coach.
 */
export type FeedbackSpeaker = {
  /** Speak a rule of the coach. */
  speak(ruleId: string, vars?: Record<string, string | number>): Promise<void>;
  /** Announce a repetition. */
  announceRep(): Promise<void>;
  /** Stop speaking. */
  stop(): Promise<void>;
  /** Whether the text to speech is available. */
  isAvailable(): Promise<boolean>;
};

/**
 * The dependencies of the speaker, so it can be tested without a device.
 */
export type FeedbackSpeakerDependencies = {
  speak: (
    text: string,
    options: { rate: number; language: string },
  ) => Promise<void>;
  stop: () => Promise<void>;
  isSpeaking: () => Promise<boolean>;
  vibrate: () => Promise<void>;
};

/**
 * The default dependencies, backed by Expo.
 */
export function createExpoSpeakerDependencies(): FeedbackSpeakerDependencies {
  return {
    speak: async (text, options) => {
      await Speech.speak(text, {
        rate: options.rate,
        language: options.language,
        pitch: 1,
      });
    },
    stop: async () => {
      await Speech.stop();
    },
    isSpeaking: () => Speech.isSpeakingAsync(),
    vibrate: async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
  };
}

/**
 * The language tag of the voice.
 */
function languageTag(locale: CoachLocale): string {
  return locale === "vi" ? "vi-VN" : "en-US";
}

/**
 * Create the speaker of the coach.
 */
export function createFeedbackSpeaker(
  preferences: VoicePreferences,
  dependencies: FeedbackSpeakerDependencies = createExpoSpeakerDependencies(),
): FeedbackSpeaker {
  const speakText = async (text: string): Promise<void> => {
    if (!preferences.enabled || text.length === 0) {
      return;
    }

    try {
      await dependencies.speak(text, {
        rate: preferences.rate,
        language: languageTag(preferences.locale),
      });
    } catch {
      // The text to speech failed: the haptic feedback keeps the correction
      // noticeable.
      await dependencies.vibrate().catch(() => undefined);
    }
  };

  return {
    async speak(ruleId: string, vars?: Record<string, string | number>) {
      const message = feedbackMessage(ruleId, preferences.locale);
      const text = vars
        ? message.replace(/\{(\w+)\}/g, (match, key: string) => {
            const value = vars[key];

            return value === undefined ? match : String(value);
          })
        : message;

      await speakText(text);
    },

    async announceRep() {
      if (!preferences.announceReps) {
        return;
      }

      await speakText(feedbackMessage("coach_good_rep", preferences.locale));
    },

    async stop() {
      try {
        await dependencies.stop();
      } catch {
        // Nothing to stop.
      }
    },

    async isAvailable() {
      try {
        await dependencies.isSpeaking();

        return true;
      } catch {
        return false;
      }
    },
  };
}
