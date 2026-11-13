import { describe, beforeEach, expect, it } from "vitest";

import {
  LOCALE_STORAGE_KEY,
  readStoredLocale,
  writeStoredLocale,
} from "./locale";

describe("the stored language", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("falls back to Vietnamese when nothing is stored", () => {
    expect(readStoredLocale()).toBe("vi");
  });

  it("returns the stored language", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");

    expect(readStoredLocale()).toBe("en");
  });

  it("falls back to the default language for an unknown value", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");

    expect(readStoredLocale()).toBe("vi");
  });

  it("stores the language under the shared key", () => {
    writeStoredLocale("en");

    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
    expect(readStoredLocale()).toBe("en");
  });
});
