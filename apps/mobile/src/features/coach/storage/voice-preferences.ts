/**
 * The voice preferences of the coach.
 *
 * The preferences live on the device only. They are not synced to the account
 * and they hold no secret: they only decide whether the coach speaks and how
 * fast it speaks.
 */

import {
  DEFAULT_VOICE_PREFERENCES,
  type VoicePreferences,
} from "../tracking/voice-preferences";

/** The key the voice preferences are stored under. */
export const VOICE_PREFERENCES_STORAGE_KEY = "aivo.coach.voice";

/**
 * The storage the preferences are read from and written to.
 *
 * The storage is a parameter so this module stays free of the native modules
 * and the tests can run against an in-memory implementation.
 */
export type VoicePreferencesStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

/**
 * The preferences of the voice.
 *
 * A stored preference always wins. A missing, unreadable or corrupt
 * preference falls back to the default preferences of the coach, which speak
 * every repetition at a normal speed in Vietnamese.
 */
export async function readVoicePreferences(
  storage: VoicePreferencesStorage,
): Promise<VoicePreferences> {
  try {
    const stored = await storage.getItem(VOICE_PREFERENCES_STORAGE_KEY);

    if (!stored) {
      return { ...DEFAULT_VOICE_PREFERENCES };
    }

    const parsed: unknown = JSON.parse(stored);

    return normalizeVoicePreferences(parsed);
  } catch {
    return { ...DEFAULT_VOICE_PREFERENCES };
  }
}

/** Store the preferences on the device. */
export async function writeVoicePreferences(
  preferences: VoicePreferences,
  storage: VoicePreferencesStorage,
): Promise<void> {
  try {
    await storage.setItem(
      VOICE_PREFERENCES_STORAGE_KEY,
      JSON.stringify(preferences),
    );
  } catch {
    // The preferences simply do not survive a restart. That is acceptable.
  }
}

/**
 * The preferences of the voice, checked one value at a time.
 *
 * A stored value that is not usable is replaced by the default of that value,
 * so one broken field never loses the other preferences.
 */
export function normalizeVoicePreferences(
  value: unknown,
): VoicePreferences {
  if (typeof value !== "object" || value === null) {
    return { ...DEFAULT_VOICE_PREFERENCES };
  }

  const candidate = value as Partial<Record<keyof VoicePreferences, unknown>>;

  return {
    enabled:
      typeof candidate.enabled === "boolean"
        ? candidate.enabled
        : DEFAULT_VOICE_PREFERENCES.enabled,
    announceReps:
      typeof candidate.announceReps === "boolean"
        ? candidate.announceReps
        : DEFAULT_VOICE_PREFERENCES.announceReps,
    rate:
      typeof candidate.rate === "number" &&
      candidate.rate >= 0.5 &&
      candidate.rate <= 2
        ? candidate.rate
        : DEFAULT_VOICE_PREFERENCES.rate,
    locale:
      candidate.locale === "en" || candidate.locale === "vi"
        ? candidate.locale
        : DEFAULT_VOICE_PREFERENCES.locale,
  };
}
