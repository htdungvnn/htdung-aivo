import { describe, expect, it } from "vitest";

import { DEFAULT_VOICE_PREFERENCES } from "../tracking/voice-preferences";
import {
  normalizeVoicePreferences,
  readVoicePreferences,
  VOICE_PREFERENCES_STORAGE_KEY,
  writeVoicePreferences,
} from "./voice-preferences";

/** A storage that keeps the values in a map. */
function createMemoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));

  return {
    getItem: async (key: string) => values.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      values.set(key, value);
    },
    values,
  };
}

describe("the voice preferences", () => {
  it("uses the default preferences when nothing is stored", async () => {
    const storage = createMemoryStorage();

    await expect(readVoicePreferences(storage)).resolves.toEqual(
      DEFAULT_VOICE_PREFERENCES,
    );
  });

  it("reads back the preferences it wrote", async () => {
    const storage = createMemoryStorage();

    await writeVoicePreferences(
      { enabled: false, announceReps: false, rate: 1.25, locale: "en" },
      storage,
    );

    await expect(readVoicePreferences(storage)).resolves.toEqual({
      enabled: false,
      announceReps: false,
      rate: 1.25,
      locale: "en",
    });
  });

  it("falls back to the defaults when the stored value is corrupt", async () => {
    const storage = createMemoryStorage({
      [VOICE_PREFERENCES_STORAGE_KEY]: "{not json",
    });

    await expect(readVoicePreferences(storage)).resolves.toEqual(
      DEFAULT_VOICE_PREFERENCES,
    );
  });

  it("keeps the usable values of a partially broken preference", () => {
    expect(
      normalizeVoicePreferences({
        enabled: false,
        announceReps: "yes",
        rate: 9,
        locale: "fr",
      }),
    ).toEqual({
      enabled: false,
      announceReps: DEFAULT_VOICE_PREFERENCES.announceReps,
      rate: DEFAULT_VOICE_PREFERENCES.rate,
      locale: DEFAULT_VOICE_PREFERENCES.locale,
    });
  });

  it("falls back to the defaults when the stored value is not an object", () => {
    expect(normalizeVoicePreferences("nope")).toEqual(
      DEFAULT_VOICE_PREFERENCES,
    );
    expect(normalizeVoicePreferences(null)).toEqual(DEFAULT_VOICE_PREFERENCES);
  });
});
