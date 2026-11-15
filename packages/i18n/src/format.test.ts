import { describe, expect, it } from "vitest";

import { formatNumber, formatWeight } from "@aivo/i18n";

/**
 * The numbers of AIVO follow the locale.
 *
 * A weight reads `76,5` in English and `76,5` in Vietnamese, but a calorie
 * target reads `1,840` in English and `1.840` in Vietnamese. The separator
 * belongs to the locale, never to a template literal.
 */
describe("the formatting of the numbers", () => {
  it("separates the thousands with the separator of the locale", () => {
    expect(formatNumber("en", 1840)).toBe("1,840");
    expect(formatNumber("vi", 1840)).toBe("1.840");
  });

  it("keeps one decimal of a weight", () => {
    expect(formatWeight("en", 76.54)).toBe("76.5");
    expect(formatWeight("vi", 76.54)).toBe("76,5");
  });

  it("rounds a weight to one decimal", () => {
    expect(formatWeight("en", 76)).toBe("76.0");
    expect(formatWeight("vi", 76)).toBe("76,0");
  });

  it("keeps the sign of a change", () => {
    expect(formatWeight("en", -1.24)).toBe("-1.2");
    expect(formatWeight("vi", 1.24)).toBe("1,2");
  });

  it("never uses a dot as the decimal separator in Vietnamese", () => {
    expect(formatWeight("vi", 76.5)).not.toContain(".");
  });

  it("never uses a comma as the decimal separator in English", () => {
    expect(formatWeight("en", 76.5)).not.toContain(",");
  });
});
