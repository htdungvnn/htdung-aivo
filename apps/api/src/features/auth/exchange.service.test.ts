import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { ExchangeService } from "./exchange.service";

function createService(clock: ReturnType<typeof createClock>) {
  const repository = createMemoryAuthRepository();
  const service = new ExchangeService({
    config: createTestConfig(),
    repository,
    now: clock.now,
  });
  return { service, repository };
}

describe("ExchangeService", () => {
  it("redeems a code exactly once", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const { code } = await service.create(
      "session_1",
      "user_1",
      "aivo://auth/callback",
    );

    const first = await service.redeem(code);
    expect(first.token).toBeTruthy();
    expect(first.userId).toBe("user_1");

    await expect(service.redeem(code)).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("rejects an unknown code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await expect(service.redeem("unknown")).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("rejects an expired code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const { code } = await service.create(
      "session_1",
      "user_1",
      "aivo://auth/callback",
    );

    clock.advance(121_000);

    await expect(service.redeem(code)).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });
});
