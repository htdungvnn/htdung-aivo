import { describe, expect, it } from "vitest";

import { buildOAuthStartUrl } from "./api";

describe("buildOAuthStartUrl", () => {
  it("targets the API with the web client", () => {
    const url = new URL(buildOAuthStartUrl("google"));

    expect(url.pathname).toBe("/auth/oauth/google");
    expect(url.searchParams.get("client")).toBe("web");
  });

  it("sends the destination the user has to come back to", () => {
    const url = new URL(
      buildOAuthStartUrl("google", "https://web.aivo.website"),
    );

    expect(url.searchParams.get("redirect")).toBe("https://web.aivo.website");
  });

  it("omits the destination when the caller does not know one", () => {
    const url = new URL(buildOAuthStartUrl("facebook"));

    // Without a destination the API falls back to the first entry of its own
    // allowlist, so the client must not send an empty value.
    expect(url.searchParams.has("redirect")).toBe(false);
  });
});
