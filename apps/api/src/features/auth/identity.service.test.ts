import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
} from "../../../test/fakes/memory";
import { IdentityService } from "./identity.service";

function createService(clock: ReturnType<typeof createClock>) {
  const repository = createMemoryAuthRepository();
  const service = new IdentityService({ repository, now: clock.now });
  return { service, repository };
}

describe("IdentityService.resolveForProvider", () => {
  it("creates a user and identity on first login", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const result = await service.resolveForProvider("google", {
      providerUserId: "google-1",
      email: "hello@example.com",
      emailVerified: true,
      displayName: "Hello",
      avatarUrl: null,
    });

    expect(result.isNewUser).toBe(true);
    expect(result.user.email).toBe("hello@example.com");
  });

  it("reuses the existing user on a second login", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const profile = {
      providerUserId: "google-1",
      email: "hello@example.com",
      emailVerified: true,
      displayName: "Hello",
      avatarUrl: null,
    };

    const first = await service.resolveForProvider("google", profile);
    const second = await service.resolveForProvider("google", profile);

    expect(second.isNewUser).toBe(false);
    expect(second.user.id).toBe(first.user.id);
  });

  it("does not merge accounts that only share an unverified email", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const email = "shared@example.com";
    const google = await service.resolveForProvider("google", {
      providerUserId: "google-1",
      email,
      emailVerified: false,
      displayName: null,
      avatarUrl: null,
    });

    const facebook = await service.resolveForProvider("facebook", {
      providerUserId: "facebook-1",
      email,
      emailVerified: false,
      displayName: null,
      avatarUrl: null,
    });

    expect(facebook.isNewUser).toBe(true);
    expect(facebook.user.id).not.toBe(google.user.id);
  });

  it("does not merge accounts that only share an unverified email with an existing account", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const email = "shared@example.com";
    await service.resolveForEmail(email, true);

    const facebook = await service.resolveForProvider("facebook", {
      providerUserId: "facebook-1",
      email,
      emailVerified: false,
      displayName: null,
      avatarUrl: null,
    });

    expect(facebook.isNewUser).toBe(true);
  });

  it("creates a separate account for an unverified provider email without an email", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    // A Facebook account without the email permission reports no email at
    // all. The user is created without one, and a second such account must
    // not collide with the first one.
    const first = await service.resolveForProvider("facebook", {
      providerUserId: "facebook-1",
      email: null,
      emailVerified: false,
      displayName: "No Email",
      avatarUrl: null,
    });
    const second = await service.resolveForProvider("facebook", {
      providerUserId: "facebook-2",
      email: null,
      emailVerified: false,
      displayName: "No Email",
      avatarUrl: null,
    });

    expect(first.user.email).toBeNull();
    expect(second.user.id).not.toBe(first.user.id);
  });

  it("does not fail when an unverified provider email already belongs to a user", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    // The account exists, but the provider email is unverified, so the
    // identity must not be linked to it. A second account is created instead.
    // The email column is unique, so the second account must not carry the
    // address, otherwise the insert fails.
    const email = "shared@example.com";
    await service.resolveForEmail(email, true);

    const facebook = await service.resolveForProvider("facebook", {
      providerUserId: "facebook-1",
      email,
      emailVerified: false,
      displayName: null,
      avatarUrl: null,
    });

    expect(facebook.isNewUser).toBe(true);
    expect(facebook.user.id).not.toBe(email);
    expect(facebook.user.email).not.toBe(email);
  });

  it("links a provider identity to an existing user when the email is verified", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const email = "hello@example.com";
    const existing = await service.resolveForEmail(email, true);

    const google = await service.resolveForProvider("google", {
      providerUserId: "google-1",
      email,
      emailVerified: true,
      displayName: null,
      avatarUrl: null,
    });

    expect(google.isNewUser).toBe(false);
    expect(google.user.id).toBe(existing.user.id);
  });
});

describe("IdentityService.resolveForEmail", () => {
  it("creates a user on first email login", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const result = await service.resolveForEmail("hello@example.com", true);

    expect(result.isNewUser).toBe(true);
    expect(result.user.email).toBe("hello@example.com");
  });

  it("reuses the existing user on a second email login", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const first = await service.resolveForEmail("hello@example.com", true);
    const second = await service.resolveForEmail("hello@example.com", true);

    expect(second.isNewUser).toBe(false);
    expect(second.user.id).toBe(first.user.id);
  });
});
