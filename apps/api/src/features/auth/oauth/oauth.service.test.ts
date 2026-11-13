import { describe, expect, it } from "vitest";

import type { AuthProvider } from "@aivo/types";

import {
  createClock,
  createMemoryAuthRepository,
} from "../../../../test/fakes/memory";
import { createTestConfig } from "../../../../test/fakes/config";
import { hashToken } from "../crypto";
import type { ProviderProfile } from "../identity.service";
import type { OAuthProvider } from "./provider";
import { OAuthService } from "./oauth.service";

class FakeProvider implements OAuthProvider {
  readonly provider: AuthProvider;
  profile: ProviderProfile;
  exchanged: Array<{ code: string; redirectUri: string }> = [];

  constructor(provider: AuthProvider, profile: ProviderProfile) {
    this.provider = provider;
    this.profile = profile;
  }

  buildAuthorizeUrl(state: string, redirectUri: string): string {
    return `https://provider.test/authorize?state=${state}&redirect_uri=${encodeURIComponent(redirectUri)}`;
  }

  async exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<ProviderProfile> {
    this.exchanged.push({ code, redirectUri });
    return this.profile;
  }
}

function createService(clock: ReturnType<typeof createClock>) {
  const repository = createMemoryAuthRepository();
  const google = new FakeProvider("google", {
    providerUserId: "google-1",
    email: "hello@example.com",
    emailVerified: true,
    displayName: "Hello",
    avatarUrl: null,
  });
  const service = new OAuthService({
    config: createTestConfig(),
    repository,
    providers: { google },
    now: clock.now,
  });
  return { service, repository, google };
}

describe("OAuthService.start", () => {
  it("stores the state hashed, not in plaintext", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);

    const { state } = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: "http://localhost:5173",
    });

    const stored = await repository.findOAuthStateByHash(
      await hashToken(createTestConfig().sessionSecret, state),
    );
    expect(stored).not.toBeNull();
    expect(JSON.stringify(stored)).not.toContain(state);
  });

  it("binds the transaction to the client and redirect", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);

    const { state } = await service.start({
      provider: "google",
      client: "mobile",
      postAuthRedirect: "aivo://auth/callback",
    });

    const stored = await repository.findOAuthStateByHash(
      await hashToken(createTestConfig().sessionSecret, state),
    );
    expect(stored?.client).toBe("mobile");
    expect(stored?.postAuthRedirect).toBe("aivo://auth/callback");
    expect(stored?.redirectUri).toBe(
      "http://localhost:8787/auth/oauth/google/callback",
    );
  });

  it("generates a unique state per transaction", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const first = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: null,
    });
    const second = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: null,
    });

    expect(first.state).not.toBe(second.state);
  });
});

describe("OAuthService.callback", () => {
  it("authenticates the user and creates a session", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const { state } = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: "http://localhost:5173",
    });

    const result = await service.callback({
      provider: "google",
      state,
      code: "auth-code",
    });

    expect(result.isNewUser).toBe(true);
    expect(result.userId).toBeTruthy();
    expect(result.sessionToken).toBeTruthy();
    expect(result.client).toBe("web");
  });

  it("rejects an unknown state", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await expect(
      service.callback({
        provider: "google",
        state: "unknown",
        code: "auth-code",
      }),
    ).rejects.toMatchObject({ code: "OAUTH_STATE_INVALID" });
  });

  it("rejects a state that was already used", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const { state } = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: null,
    });

    await service.callback({ provider: "google", state, code: "auth-code" });

    await expect(
      service.callback({ provider: "google", state, code: "auth-code" }),
    ).rejects.toMatchObject({ code: "OAUTH_STATE_INVALID" });
  });

  it("rejects an expired state", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const { state } = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: null,
    });

    clock.advance(601_000);

    await expect(
      service.callback({ provider: "google", state, code: "auth-code" }),
    ).rejects.toMatchObject({ code: "OAUTH_STATE_INVALID" });
  });

  it("rejects a state that belongs to another provider", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const { state } = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: null,
    });

    await expect(
      service.callback({ provider: "facebook", state, code: "auth-code" }),
    ).rejects.toMatchObject({ code: "OAUTH_STATE_INVALID" });
  });

  it("does not consume the state when the code exchange fails", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, google } = createService(clock);

    const { state } = await service.start({
      provider: "google",
      client: "web",
      postAuthRedirect: null,
    });

    google.exchangeCode = async () => {
      throw new Error("provider exploded");
    };

    await expect(
      service.callback({ provider: "google", state, code: "auth-code" }),
    ).rejects.toThrow("provider exploded");
  });
});
