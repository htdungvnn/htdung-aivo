/**
 * The preferences of the voice of the coach.
 *
 * The preferences live in their own module, free of any native import, so the
 * settings screen and the storage can use them without pulling in the text to
 * speech of the device.
 */

import type { CoachLocale } from "@aivo/coach-content";

/** The preferences of the voice. */
export type VoicePreferences = {
  /** Whether the coach speaks at all. */
  enabled: boolean;
  /** Whether the coach announces every repetition. */
  announceReps: boolean;
  /** The speed of the voice. */
  rate: number;
  /** The language of the voice. */
  locale: CoachLocale;
};

/** The preferences used when the user never changed them. */
export const DEFAULT_VOICE_PREFERENCES: VoicePreferences = {
  enabled: true,
  announceReps: true,
  rate: 1,
  locale: "vi",
};
