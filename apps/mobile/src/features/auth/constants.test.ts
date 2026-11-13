import { describe, expect, it } from "vitest";

import {
  API_BASE_URL,
  MOBILE_REDIRECT_URI,
  normalizeBaseUrl,
} from "./constants";

describe("auth constants", () => {
  it("removes the trailing slashes of a base url", () => {
    expect(normalizeBaseUrl("https://api.example.com/")).toBe(
      "https://api.example.com",
    );
    expect(normalizeBaseUrl("https://api.example.com///")).toBe(
      "https://api.example.com",
    );
    expect(normalizeBaseUrl("https://api.example.com")).toBe(
      "https://api.example.com",
    );
  });

  it("keeps the base url free of a double slash before a path", () => {
    expect(`${API_BASE_URL}/auth/session`).not.toContain("//auth");
  });

  it("uses the mobile deep link of the API allowlist", () => {
    expect(MOBILE_REDIRECT_URI).toBe("aivo://auth/callback");
  });
});
