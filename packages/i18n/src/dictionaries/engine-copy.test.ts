import { describe, expect, it } from "vitest";

import { engineCopy } from "./engine-copy";
import { en, vi } from "./index";

/**
 * The copy of the engine has to exist in both languages.
 *
 * The engine returns the key of a sentence and never the sentence itself, so
 * a missing key renders as the key in the interface. This suite is the
 * guard: every key of the Vietnamese copy has to exist in the English copy,
 * and every key of the engine has to be in the dictionary of the app.
 */
describe("the copy of the engine", () => {
  it("carries the same keys in both languages", () => {
    expect(Object.keys(engineCopy.en).sort()).toEqual(
      Object.keys(engineCopy.vi).sort(),
    );
  });

  it("is part of the dictionary of the app", () => {
    for (const key of Object.keys(engineCopy.vi)) {
      expect(vi).toHaveProperty(key);
      expect(en).toHaveProperty(key);
    }
  });

  it("names every sentence with the prefix of the engine", () => {
    for (const key of Object.keys(engineCopy.vi)) {
      expect(key.startsWith("engineCopy.")).toBe(true);
    }
  });

  it("never leaves a placeholder without a value", () => {
    const english: Record<string, string> = engineCopy.en;

    for (const [key, sentence] of Object.entries(engineCopy.vi)) {
      const placeholders = sentence.match(/\{(\w+)\}/g) ?? [];
      const translation = english[key] ?? "";

      // The same sentence has the same placeholders in both languages, so a
      // translation never loses a number.
      expect(translation.match(/\{(\w+)\}/g) ?? []).toEqual(placeholders);
    }
  });
});
