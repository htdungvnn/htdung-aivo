import { describe, expect, it } from "vitest";

import { bodyStateMessage } from "./body-state";

/**
 * The copy of the state of the body.
 *
 * The engine decides which sentence applies and the client writes the words,
 * so every readiness category needs exactly one sentence. The dictionary
 * proves that the sentence exists in every language of the product, so this
 * suite only proves that the engine names it.
 */
describe("the copy of the state of the body", () => {
  const categories = [
    "READY",
    "MOSTLY_READY",
    "MODERATE_RECOVERY_NEEDED",
    "RECOVERY_RECOMMENDED",
    "INSUFFICIENT_DATA",
  ] as const;

  it("names a sentence for every readiness category", () => {
    for (const category of categories) {
      const message = bodyStateMessage(category);

      expect(message).not.toBeNull();
      expect(typeof message!.key).toBe("string");
      expect(message!.key.length).toBeGreaterThan(0);
    }
  });

  it("names the sentence with the prefix of the engine", () => {
    for (const category of categories) {
      expect(bodyStateMessage(category)!.key.startsWith("engineCopy.")).toBe(
        true,
      );
    }
  });

  it("never names the same sentence twice", () => {
    const keys = categories.map((category) => bodyStateMessage(category)!.key);

    expect(new Set(keys).size).toBe(keys.length);
  });
});
