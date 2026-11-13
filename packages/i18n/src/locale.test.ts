import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCALE,
  isLocale,
  localeTag,
  resolveLocale,
  SUPPORTED_LOCALES,
} from "./locale";

describe("resolveLocale", () => {
  it("keeps an exact locale", () => {
    expect(resolveLocale("vi")).toBe("vi");
    expect(resolveLocale("en")).toBe("en");
  });

  it("ignores the case", () => {
    expect(resolveLocale("VI")).toBe("vi");
    expect(resolveLocale("En")).toBe("en");
  });

  it("narrows a regional tag to its language", () => {
    expect(resolveLocale("vi-VN")).toBe("vi");
    expect(resolveLocale("en-US")).toBe("en");
    expect(resolveLocale("en_GB")).toBe("en");
  });

  it("falls back to the default locale for an unknown language", () => {
    expect(resolveLocale("fr")).toBe(DEFAULT_LOCALE);
    expect(resolveLocale("ja-JP")).toBe(DEFAULT_LOCALE);
  });

  it("falls back to the default locale for an empty value", () => {
    expect(resolveLocale(null)).toBe(DEFAULT_LOCALE);
    expect(resolveLocale(undefined)).toBe(DEFAULT_LOCALE);
    expect(resolveLocale("")).toBe(DEFAULT_LOCALE);
    expect(resolveLocale("   ")).toBe(DEFAULT_LOCALE);
  });
});

describe("isLocale", () => {
  it("accepts a supported locale", () => {
    expect(isLocale("vi")).toBe(true);
    expect(isLocale("en")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(7)).toBe(false);
  });
});

describe("the supported locales", () => {
  it("puts the default locale first", () => {
    expect(SUPPORTED_LOCALES[0]).toBe(DEFAULT_LOCALE);
  });
});

describe("localeTag", () => {
  it("returns the full tag used by Intl", () => {
    expect(localeTag("vi")).toBe("vi-VN");
    expect(localeTag("en")).toBe("en-US");
  });
});
