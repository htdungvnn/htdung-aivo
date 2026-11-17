import { describe, expect, it } from "vitest";

import { t as translate, type TranslationKey } from "@aivo/i18n";

import { failureMessage } from "./failure-message";

/**
 * The sentence of a failure.
 *
 * The interface never shows the raw message of a failure. A failure with a
 * code becomes the sentence of that code in the language of the visitor; a
 * failure without a code falls back to the copy of the screen.
 */
const vi = (key: TranslationKey) => translate("vi", key);
const en = (key: TranslationKey) => translate("en", key);

describe("the sentence of a failure", () => {
  it("uses the sentence of the code of the API", () => {
    const message = failureMessage(
      "vi",
      vi,
      { code: "NUTRITION_MEAL_NOT_FOUND" },
      "nutrition.unableToLoad",
    );

    expect(message).toBe("Không tìm thấy bữa ăn này.");
    expect(message).not.toContain("NUTRITION_MEAL_NOT_FOUND");
  });

  it("uses the sentence of the code in the language of the visitor", () => {
    const message = failureMessage(
      "en",
      en,
      { code: "NUTRITION_MEAL_NOT_FOUND" },
      "nutrition.unableToLoad",
    );

    expect(message).toBe("That meal could not be found.");
  });

  it("falls back to the copy of the screen for a failure without a code", () => {
    const message = failureMessage(
      "vi",
      vi,
      new Error("Failed to fetch"),
      "nutrition.unableToLoad",
    );

    expect(message).toBe("Không tải được dữ liệu dinh dưỡng của bạn.");
    expect(message).not.toContain("Failed to fetch");
  });

  it("never shows the message of a runtime failure", () => {
    const message = failureMessage(
      "vi",
      vi,
      new Error("Network request failed: ECONNREFUSED 10.0.0.1:8787"),
      "nutrition.unableToLoad",
    );

    expect(message).not.toContain("ECONNREFUSED");
    expect(message).not.toContain("10.0.0.1");
  });

  it("never shows the code of an unknown failure", () => {
    const message = failureMessage(
      "vi",
      vi,
      { code: "SOME_CODE_FROM_A_NEWER_SERVER" },
      "nutrition.unableToLoad",
    );

    expect(message).not.toContain("SOME_CODE_FROM_A_NEWER_SERVER");
    expect(message.length).toBeGreaterThan(0);
  });

  it("falls back to the copy of the screen for a value that is not a failure", () => {
    const message = failureMessage("vi", vi, null, "nutrition.unableToLoad");

    expect(message).toBe("Không tải được dữ liệu dinh dưỡng của bạn.");
  });
});
