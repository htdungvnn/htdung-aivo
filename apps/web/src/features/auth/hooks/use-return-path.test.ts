import { describe, expect, it } from "vitest";

import { isAllowedReturnPath } from "./use-return-path";

describe("isAllowedReturnPath", () => {
  it("allows the five destinations", () => {
    expect(isAllowedReturnPath("/home")).toBe(true);
    expect(isAllowedReturnPath("/plan")).toBe(true);
    expect(isAllowedReturnPath("/coach")).toBe(true);
    expect(isAllowedReturnPath("/progress")).toBe(true);
    expect(isAllowedReturnPath("/profile")).toBe(true);
  });

  it("allows a screen nested in a destination", () => {
    expect(isAllowedReturnPath("/progress/reports/weekly/report-42")).toBe(true);
    expect(isAllowedReturnPath("/plan/nutrition/scan")).toBe(true);
  });

  it("refuses a path outside the app", () => {
    expect(isAllowedReturnPath("/login")).toBe(false);
    expect(isAllowedReturnPath("/onboarding")).toBe(false);
    expect(isAllowedReturnPath("/")).toBe(false);
  });

  it("refuses a path that leaves the origin of the app", () => {
    expect(isAllowedReturnPath("//evil.example.com")).toBe(false);
    expect(isAllowedReturnPath("https://evil.example.com")).toBe(false);
    expect(isAllowedReturnPath("javascript:alert(1)")).toBe(false);
  });

  it("refuses a path that only looks like a destination", () => {
    expect(isAllowedReturnPath("/home-evil")).toBe(false);
    expect(isAllowedReturnPath("/homepage")).toBe(false);
  });

  it("refuses an empty path", () => {
    expect(isAllowedReturnPath("")).toBe(false);
    expect(isAllowedReturnPath(null)).toBe(false);
    expect(isAllowedReturnPath(undefined)).toBe(false);
  });
});