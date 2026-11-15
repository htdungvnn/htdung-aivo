import { describe, expect, it } from "vitest";

import { apiErrorKey, apiErrorMessage } from "./error-message";

describe("apiErrorMessage", () => {
  it("returns the Vietnamese sentence of a known code", () => {
    expect(apiErrorMessage("vi", "DASHBOARD_INTERNAL_ERROR")).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
  });

  it("returns the English sentence of a known code", () => {
    expect(apiErrorMessage("en", "DASHBOARD_INTERNAL_ERROR")).toBe(
      "Something went wrong. Please try again.",
    );
  });

  it("falls back to the generic message for an unknown code", () => {
    expect(apiErrorMessage("vi", "SOME_CODE_FROM_THE_FUTURE")).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
  });

  it("falls back to the generic message for a missing code", () => {
    expect(apiErrorMessage("vi", undefined)).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
    expect(apiErrorMessage("vi", null)).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
    expect(apiErrorMessage("vi", "")).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
  });

  it("never returns the code itself", () => {
    expect(apiErrorMessage("en", "SOME_CODE_FROM_THE_FUTURE")).not.toContain(
      "SOME_CODE_FROM_THE_FUTURE",
    );
  });

  it("never returns an empty sentence", () => {
    expect(apiErrorMessage("vi", "DASHBOARD_NO_DATA").length).toBeGreaterThan(0);
    expect(apiErrorMessage("en", "DASHBOARD_NO_DATA").length).toBeGreaterThan(0);
  });
});

describe("apiErrorKey", () => {
  it("returns the key of a known code", () => {
    expect(apiErrorKey("DASHBOARD_NO_DATA")).toBe("errors.DASHBOARD_NO_DATA");
  });

  it("returns the generic key for an unknown code", () => {
    expect(apiErrorKey("NOPE")).toBe("errors.generic");
  });
});
