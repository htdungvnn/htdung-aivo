import { describe, expect, it } from "vitest";

import {
  sanitizeOtpInput,
  splitPastedCode,
  validateEmail,
  validateOtpCode,
} from "./otp";

describe("validateEmail", () => {
  it("accepts a valid address", () => {
    expect(validateEmail("user@example.com")).toBeNull();
  });

  it("rejects an invalid address", () => {
    expect(validateEmail("not-an-email")).not.toBeNull();
  });

  it("rejects an empty address", () => {
    expect(validateEmail("")).not.toBeNull();
  });

  it("accepts an address with surrounding whitespace", () => {
    expect(validateEmail("  user@example.com  ")).toBeNull();
  });
});

describe("validateOtpCode", () => {
  it("accepts six digits", () => {
    expect(validateOtpCode("123456")).toBeNull();
  });

  it("rejects a code that is too short", () => {
    expect(validateOtpCode("12345")).not.toBeNull();
  });

  it("rejects a code with letters", () => {
    expect(validateOtpCode("12345a")).not.toBeNull();
  });

  it("rejects an empty code", () => {
    expect(validateOtpCode("")).not.toBeNull();
  });
});

describe("sanitizeOtpInput", () => {
  it("keeps only digits", () => {
    expect(sanitizeOtpInput("1a2b3c")).toBe("123");
  });

  it("caps the value at six digits", () => {
    expect(sanitizeOtpInput("1234567890")).toBe("123456");
  });
});

describe("splitPastedCode", () => {
  it("distributes a pasted code across the boxes", () => {
    expect(splitPastedCode("123456")).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  it("ignores non-digit characters in a pasted code", () => {
    expect(splitPastedCode("123 456")).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  it("caps a pasted code at six digits", () => {
    expect(splitPastedCode("1234567890")).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
    ]);
  });
});
