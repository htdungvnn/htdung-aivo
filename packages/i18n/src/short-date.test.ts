import { describe, expect, it } from "vitest";

import { shortDateLabel } from "./short-date";

/**
 * The date axis of a chart follows the locale.
 *
 * A Vietnamese reader reads `07/11` as the seventh of November, an English
 * reader reads it as the twelfth of March. The label follows the locale, so
 * the reader never has to guess.
 */
describe("the short label of a date", () => {
  it("writes the day first in Vietnamese", () => {
    expect(shortDateLabel("vi", "2026-11-07")).toBe("07/11");
  });

  it("writes the month first in English", () => {
    expect(shortDateLabel("en", "2026-11-07")).toBe("11/07");
  });

  it("keeps a label that is not a date", () => {
    expect(shortDateLabel("vi", "today")).toBe("today");
    expect(shortDateLabel("en", "today")).toBe("today");
  });

  it("keeps a date it cannot read", () => {
    expect(shortDateLabel("en", "2026-11")).toBe("2026-11");
  });

  it("never reads the same label in the two locales", () => {
    expect(shortDateLabel("vi", "2026-03-12")).not.toBe(
      shortDateLabel("en", "2026-03-12"),
    );
  });
});
