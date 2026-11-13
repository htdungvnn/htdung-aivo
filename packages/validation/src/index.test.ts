import { describe, expect, it } from "vitest";

import {
  emailSchema,
  normalizeEmail,
  requestOtpSchema,
  verifyOtpSchema,
} from "./index";

describe("normalizeEmail", () => {
  it("trims and lowercases the address", () => {
    expect(normalizeEmail("  Hello@Example.COM ")).toBe("hello@example.com");
  });

  it("is idempotent", () => {
    const once = normalizeEmail("hello@example.com");
    expect(normalizeEmail(once)).toBe(once);
  });
});

describe("emailSchema", () => {
  it("accepts a valid address and normalizes it", () => {
    expect(emailSchema.parse(" User@Example.com ")).toBe("user@example.com");
  });

  it("rejects a malformed address", () => {
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });

  it("rejects an empty address", () => {
    expect(emailSchema.safeParse("").success).toBe(false);
  });
});

describe("requestOtpSchema", () => {
  it("parses a normalized email", () => {
    expect(requestOtpSchema.parse({ email: " A@B.com " })).toEqual({
      email: "a@b.com",
    });
  });

  it("rejects an invalid email", () => {
    expect(requestOtpSchema.safeParse({ email: "nope" }).success).toBe(false);
  });
});

describe("verifyOtpSchema", () => {
  it("accepts a 6 digit code", () => {
    expect(verifyOtpSchema.parse({ email: "a@b.com", code: "482921" })).toEqual(
      {
        email: "a@b.com",
        code: "482921",
      },
    );
  });

  it("rejects a code that is not 6 digits", () => {
    expect(
      verifyOtpSchema.safeParse({ email: "a@b.com", code: "12345" }).success,
    ).toBe(false);
    expect(
      verifyOtpSchema.safeParse({ email: "a@b.com", code: "12345a" }).success,
    ).toBe(false);
  });

  it("accepts an optional client discriminator", () => {
    expect(
      verifyOtpSchema.parse({
        email: "a@b.com",
        code: "482921",
        client: "mobile",
      }),
    ).toEqual({
      email: "a@b.com",
      code: "482921",
      client: "mobile",
    });
  });

  it("rejects an unknown client discriminator", () => {
    expect(
      verifyOtpSchema.safeParse({
        email: "a@b.com",
        code: "482921",
        client: "desktop",
      }).success,
    ).toBe(false);
  });
});
