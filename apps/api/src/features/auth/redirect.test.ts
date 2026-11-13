import { describe, expect, it } from "vitest";

import { resolveRedirect, resolveRedirectForClient } from "./redirect";

describe("resolveRedirect", () => {
  const allowlist = [
    "http://localhost:5173",
    "http://localhost:5173/dashboard",
  ];

  it("keeps an allowlisted destination", () => {
    expect(
      resolveRedirect("http://localhost:5173/dashboard", allowlist, "/"),
    ).toBe("http://localhost:5173/dashboard");
  });

  it("falls back for an external destination", () => {
    expect(resolveRedirect("https://evil.example.com", allowlist, "/")).toBe(
      "/",
    );
  });

  it("falls back for a protocol relative destination", () => {
    expect(resolveRedirect("//evil.example.com", allowlist, "/")).toBe("/");
  });

  it("falls back for a destination that only shares a prefix", () => {
    expect(
      resolveRedirect("http://localhost:5173.evil.com", allowlist, "/"),
    ).toBe("/");
  });

  it("falls back for an empty destination", () => {
    expect(resolveRedirect("", allowlist, "/")).toBe("/");
    expect(resolveRedirect(null, allowlist, "/")).toBe("/");
    expect(resolveRedirect(undefined, allowlist, "/")).toBe("/");
  });

  it("trims surrounding whitespace before matching", () => {
    expect(resolveRedirect("  http://localhost:5173  ", allowlist, "/")).toBe(
      "http://localhost:5173",
    );
  });
});

describe("resolveRedirectForClient", () => {
  const allowlist = {
    web: ["http://localhost:5173"],
    mobile: ["aivo://auth/callback"],
  };

  it("uses the mobile allowlist for the mobile client", () => {
    expect(
      resolveRedirectForClient("aivo://auth/callback", "mobile", allowlist, ""),
    ).toBe("aivo://auth/callback");
  });

  it("does not allow a web destination for the mobile client", () => {
    expect(
      resolveRedirectForClient(
        "http://localhost:5173",
        "mobile",
        allowlist,
        "",
      ),
    ).toBe("");
  });

  it("does not allow a mobile destination for the web client", () => {
    expect(
      resolveRedirectForClient("aivo://auth/callback", "web", allowlist, "/"),
    ).toBe("/");
  });
});
