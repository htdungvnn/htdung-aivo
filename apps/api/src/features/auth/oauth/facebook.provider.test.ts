import { describe, expect, it } from "vitest";

import { FacebookProvider } from "./facebook.provider";

const CONFIG = {
  clientId: "1381064767527245",
  clientSecret: "facebook-secret",
};

function readScope(authorizeUrl: string): string {
  return new URL(authorizeUrl).searchParams.get("scope") ?? "";
}

describe("FacebookProvider.buildAuthorizeUrl", () => {
  it("requests only the scopes the Meta app grants", () => {
    const provider = new FacebookProvider(CONFIG);

    const url = provider.buildAuthorizeUrl(
      "state-1",
      "https://api.aivo.website/auth/oauth/facebook/callback",
    );

    expect(readScope(url)).toBe("public_profile");
  });

  it("keeps the redirect URI and the state untouched", () => {
    const provider = new FacebookProvider(CONFIG);

    const url = new URL(
      provider.buildAuthorizeUrl(
        "state-1",
        "https://api.aivo.website/auth/oauth/facebook/callback",
      ),
    );

    expect(url.origin + url.pathname).toBe(
      "https://www.facebook.com/v21.0/dialog/oauth",
    );
    expect(url.searchParams.get("client_id")).toBe(CONFIG.clientId);
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://api.aivo.website/auth/oauth/facebook/callback",
    );
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("state")).toBe("state-1");
  });

  it("requests the email scope when it is explicitly enabled", () => {
    const provider = new FacebookProvider({
      ...CONFIG,
      scopes: ["public_profile", "email"],
    });

    expect(
      readScope(
        provider.buildAuthorizeUrl(
          "state-1",
          "https://api.aivo.website/auth/oauth/facebook/callback",
        ),
      ),
    ).toBe("public_profile,email");
  });
});
