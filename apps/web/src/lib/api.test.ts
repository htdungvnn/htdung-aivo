import { describe, expect, it } from "vitest";

import { normalizeBaseUrl } from "./api";

describe("normalizeBaseUrl", () => {
  it("keeps a base url without a trailing slash", () => {
    expect(normalizeBaseUrl("https://api.example.com")).toBe(
      "https://api.example.com",
    );
  });

  it("removes a trailing slash", () => {
    expect(normalizeBaseUrl("https://api.example.com/")).toBe(
      "https://api.example.com",
    );
  });

  it("removes every trailing slash", () => {
    expect(normalizeBaseUrl("https://api.example.com///")).toBe(
      "https://api.example.com",
    );
  });

  it("keeps a path that is not a bare origin", () => {
    expect(normalizeBaseUrl("https://example.com/api/")).toBe(
      "https://example.com/api",
    );
  });

  it("does not touch the scheme separator", () => {
    expect(normalizeBaseUrl("https://api.example.com")).not.toContain(
      "https:/api",
    );
  });

  it("returns an empty value unchanged", () => {
    expect(normalizeBaseUrl("")).toBe("");
  });
});
