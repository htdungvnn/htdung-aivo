import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { hashToken } from "./crypto";
import { SessionService } from "./session.service";

function createService(clock: ReturnType<typeof createClock>) {
  const repository = createMemoryAuthRepository();
  const service = new SessionService({
    config: createTestConfig(),
    repository,
    now: clock.now,
  });
  return { service, repository };
}

async function createUser(
  repository: ReturnType<typeof createMemoryAuthRepository>,
) {
  return repository.createUser({
    id: "user_1",
    email: "hello@example.com",
    displayName: null,
    avatarUrl: null,
    now: "2026-01-01T00:00:00.000Z",
  });
}

describe("SessionService.create", () => {
  it("returns a raw token that is never stored", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);
    const user = await createUser(repository);

    const { session, token } = await service.create(user.id);

    expect(token).toBeTruthy();
    expect(session.userId).toBe(user.id);
    expect(session.revokedAt).toBeNull();

    const stored = await repository.findSessionByTokenHash(
      await hashToken(createTestConfig().sessionSecret, token),
    );
    expect(stored).not.toBeNull();
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  it("expires the session after the configured TTL", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);
    const user = await createUser(repository);

    const { token } = await service.create(user.id);
    const ttl = createTestConfig().sessionTtlMinutes * 60_000;

    clock.advance(ttl - 1);
    await expect(service.validate(token)).resolves.toBeTruthy();

    clock.advance(2);
    await expect(service.validate(token)).rejects.toMatchObject({
      code: "SESSION_EXPIRED",
    });
  });
});

describe("SessionService.validate", () => {
  it("accepts a valid token", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);
    const user = await createUser(repository);
    const { token } = await service.create(user.id);

    const result = await service.validate(token);

    expect(result.user.id).toBe(user.id);
    expect(result.session.userId).toBe(user.id);
  });

  it("rejects an unknown token", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await expect(service.validate("not-a-real-token")).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("rejects an empty token", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await expect(service.validate("")).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("rejects a revoked session", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);
    const user = await createUser(repository);
    const { token } = await service.create(user.id);

    await service.revoke(token);

    await expect(service.validate(token)).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("rejects a token issued with a different secret", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const repository = createMemoryAuthRepository();
    const other = new SessionService({
      config: createTestConfig({ sessionSecret: "another-secret" }),
      repository,
      now: clock.now,
    });
    const service = new SessionService({
      config: createTestConfig(),
      repository,
      now: clock.now,
    });
    const user = await createUser(repository);

    const { token } = await other.create(user.id);

    await expect(service.validate(token)).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });
});

describe("SessionService.revoke", () => {
  it("revokes the session server side", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);
    const user = await createUser(repository);
    const { token } = await service.create(user.id);

    await service.revoke(token);

    const stored = await repository.findSessionByTokenHash(
      await hashToken(createTestConfig().sessionSecret, token),
    );
    expect(stored?.revokedAt).not.toBeNull();
  });

  it("is idempotent", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, repository } = createService(clock);
    const user = await createUser(repository);
    const { token } = await service.create(user.id);

    await service.revoke(token);
    await expect(service.revoke(token)).resolves.toBeUndefined();
  });

  it("ignores an unknown token", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await expect(service.revoke("nope")).resolves.toBeUndefined();
  });
});
