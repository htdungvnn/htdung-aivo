import { describe, expect, it } from "vitest";

import { dictionaries, en, vi } from "./dictionaries";
import { formatDate, formatNumber } from "./format";
import { t } from "./index";

describe("formatNumber", () => {
  it("uses the separator of the locale", () => {
    expect(formatNumber("vi", 1840)).toBe("1.840");
    expect(formatNumber("en", 1840)).toBe("1,840");
  });

  it("formats a fraction", () => {
    expect(formatNumber("vi", 0.5, { style: "percent" })).toBe("50%");
  });
});

describe("formatDate", () => {
  it("formats a date for the locale", () => {
    const date = new Date("2026-11-13T00:00:00.000Z");

    expect(formatDate("vi", date, { dateStyle: "long", timeZone: "UTC" })).toContain("2026");
    expect(formatDate("en", date, { dateStyle: "long", timeZone: "UTC" })).toContain("2026");
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatDate("en", "not-a-date")).toBe("");
  });
});

describe("t", () => {
  it("returns the copy of the locale", () => {
    expect(t("vi", "common.back")).toBe("Quay lại");
    expect(t("en", "common.back")).toBe("Back");
  });

  it("interpolates a variable", () => {
    expect(t("en", "common.stepOf", { current: 2, total: 11 })).toBe("Step 2 of 11");
    expect(t("vi", "common.stepOf", { current: 2, total: 11 })).toBe("Bước 2 / 11");
  });

  it("leaves a placeholder in place when the variable is missing", () => {
    expect(t("en", "common.stepOf", { current: 2 })).toBe("Step 2 of {total}");
  });

  it("falls back to the key when nothing matches", () => {
    expect(t("vi", "missing.key" as never)).toBe("missing.key");
  });
});

describe("the dictionaries", () => {
  it("carries the same keys in both languages", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
  });

  it("has a non-empty string for every key", () => {
    for (const [key, value] of Object.entries(dictionaries.vi)) {
      expect(value, `vi.${key}`).not.toBe("");
    }

    for (const [key, value] of Object.entries(dictionaries.en)) {
      expect(value, `en.${key}`).not.toBe("");
    }
  });

  it("translates the default locale into Vietnamese", () => {
    expect(dictionaries.vi["nav.features"]).toBe("Tính năng");
  });
});
