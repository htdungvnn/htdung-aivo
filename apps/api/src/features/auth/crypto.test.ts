import { describe, expect, it } from "vitest";

import {
  generateOtp,
  generateToken,
  hashOtp,
  hashToken,
  timingSafeEqual,
} from "./crypto";

describe("generateOtp", () => {
  it("generates exactly 6 digits", () => {
    for (let index = 0; index < 200; index += 1) {
      expect(generateOtp()).toMatch(/^\d{6}$/);
    }
  });

  it("does not repeat within a small sample", () => {
    const codes = new Set<string>();
    for (let index = 0; index < 50; index += 1) {
      codes.add(generateOtp());
    }
    expect(codes.size).toBeGreaterThan(45);
  });
});

describe("generateToken", () => {
  it("generates a URL safe token", () => {
    expect(generateToken()).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("generates unique tokens", () => {
    const tokens = new Set<string>();
    for (let index = 0; index < 100; index += 1) {
      tokens.add(generateToken());
    }
    expect(tokens.size).toBe(100);
  });
});

describe("hashOtp", () => {
  it("is deterministic for the same email and code", async () => {
    const first = await hashOtp("secret", "a@b.com", "123456");
    const second = await hashOtp("secret", "a@b.com", "123456");
    expect(first).toBe(second);
  });

  it("differs per email", async () => {
    const first = await hashOtp("secret", "a@b.com", "123456");
    const second = await hashOtp("secret", "c@d.com", "123456");
    expect(first).not.toBe(second);
  });

  it("differs per secret", async () => {
    const first = await hashOtp("secret-a", "a@b.com", "123456");
    const second = await hashOtp("secret-b", "a@b.com", "123456");
    expect(first).not.toBe(second);
  });

  it("never contains the plaintext code", async () => {
    const hash = await hashOtp("secret", "a@b.com", "123456");
    expect(hash).not.toContain("123456");
  });
});

describe("hashToken", () => {
  it("is deterministic and does not contain the token", async () => {
    const token = generateToken();
    const hash = await hashToken("secret", token);
    expect(await hashToken("secret", token)).toBe(hash);
    expect(hash).not.toContain(token);
  });
});

describe("timingSafeEqual", () => {
  it("returns true for equal strings", () => {
    expect(timingSafeEqual("abcdef", "abcdef")).toBe(true);
  });

  it("returns false for different strings of the same length", () => {
    expect(timingSafeEqual("abcdef", "abcdeg")).toBe(false);
  });

  it("returns false for different lengths", () => {
    expect(timingSafeEqual("abc", "abcd")).toBe(false);
  });
});
