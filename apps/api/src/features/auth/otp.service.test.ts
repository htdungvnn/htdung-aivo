import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { OtpService } from "./otp.service";

function createService(clock: ReturnType<typeof createClock>) {
  const repository = createMemoryAuthRepository();
  const emailService = createRecordingEmailService();
  const service = new OtpService({
    config: createTestConfig(),
    repository,
    emailService,
    now: clock.now,
  });
  return { service, repository, emailService };
}

describe("OtpService.requestOtp", () => {
  it("delivers a 6 digit code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, emailService } = createService(clock);

    await service.requestOtp("hello@example.com");

    expect(emailService.sent).toHaveLength(1);
    expect(emailService.sent[0]?.code).toMatch(/^\d{6}$/);
    expect(emailService.sent[0]?.email).toBe("hello@example.com");
    expect(emailService.sent[0]?.expiresInMinutes).toBe(5);
  });

  it("never stores the plaintext code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, emailService } = createService(clock);

    await service.requestOtp("hello@example.com");
    const code = emailService.sent[0]!.code;

    const challenge =
      await service["ctx"].repository.findLatestOtpChallenge(
        "hello@example.com",
      );
    expect(challenge).not.toBeNull();
    expect(challenge!.codeHash).not.toContain(code);
  });

  it("expires the challenge after the configured TTL", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await service.requestOtp("hello@example.com");

    clock.advance(5 * 60_000 + 1);
    const challenge =
      await service["ctx"].repository.findLatestOtpChallenge(
        "hello@example.com",
      );
    expect(challenge).not.toBeNull();
    expect(new Date(challenge!.expiresAt).getTime()).toBeLessThan(
      clock.now().getTime(),
    );
  });

  it("does not keep a challenge when the email could not be delivered", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const repository = createMemoryAuthRepository();
    const service = new OtpService({
      config: createTestConfig(),
      repository,
      emailService: {
        async sendOtp() {
          throw new Error("email provider unavailable");
        },
      },
      now: clock.now,
    });

    await expect(service.requestOtp("hello@example.com")).rejects.toThrow(
      "email provider unavailable",
    );

    // The failed delivery must not leave an active challenge behind, because
    // the user never received a code.
    expect(
      await repository.findLatestOtpChallenge("hello@example.com"),
    ).toBeNull();
    expect(await service.resendCooldownRemaining("hello@example.com")).toBe(0);
  });
});

describe("OtpService.verifyOtp", () => {
  async function requestAndGetCode(
    clock: ReturnType<typeof createClock>,
    email = "hello@example.com",
  ) {
    const { service, emailService } = createService(clock);
    await service.requestOtp(email);
    return { service, code: emailService.sent[0]!.code };
  }

  it("creates a user and a session for a valid code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, code } = await requestAndGetCode(clock);

    const result = await service.verifyOtp("hello@example.com", code);

    expect(result.isNewUser).toBe(true);
    expect(result.user.email).toBe("hello@example.com");
    expect(result.session.id).toBeTruthy();
    expect(result.token).toBeTruthy();
  });

  it("rejects an invalid code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = await requestAndGetCode(clock);

    await expect(
      service.verifyOtp("hello@example.com", "000000"),
    ).rejects.toMatchObject({
      code: "OTP_INVALID",
    });
  });

  it("rejects an expired code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, code } = await requestAndGetCode(clock);

    clock.advance(5 * 60_000 + 1);

    await expect(
      service.verifyOtp("hello@example.com", code),
    ).rejects.toMatchObject({
      code: "OTP_EXPIRED",
    });
  });

  it("rejects a code that was already consumed", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, code } = await requestAndGetCode(clock);

    await service.verifyOtp("hello@example.com", code);

    await expect(
      service.verifyOtp("hello@example.com", code),
    ).rejects.toMatchObject({
      code: "OTP_INVALID",
    });
  });

  it("increments the attempt counter on a wrong code", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, code } = await requestAndGetCode(clock);

    await expect(
      service.verifyOtp("hello@example.com", "000000"),
    ).rejects.toMatchObject({
      code: "OTP_INVALID",
    });

    // The correct code still works because the limit was not reached yet.
    await expect(
      service.verifyOtp("hello@example.com", code),
    ).resolves.toBeTruthy();
  });

  it("rejects the correct code once the attempt limit is exceeded", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service, code } = await requestAndGetCode(clock);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        service.verifyOtp("hello@example.com", "000000"),
      ).rejects.toMatchObject({
        code: "OTP_INVALID",
      });
    }

    await expect(
      service.verifyOtp("hello@example.com", code),
    ).rejects.toMatchObject({
      code: "OTP_ATTEMPTS_EXCEEDED",
    });
  });

  it("rejects an unknown email", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await expect(
      service.verifyOtp("nobody@example.com", "123456"),
    ).rejects.toMatchObject({
      code: "OTP_INVALID",
    });
  });

  it("reuses the existing user on a second login", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    const emailService = createRecordingEmailService();
    const repository = createMemoryAuthRepository();
    const second = new OtpService({
      config: createTestConfig(),
      repository,
      emailService,
      now: clock.now,
    });

    await second.requestOtp("hello@example.com");
    const code = emailService.sent[0]!.code;
    const first = await second.verifyOtp("hello@example.com", code);

    clock.advance(10_000);
    await second.requestOtp("hello@example.com");
    const secondCode = emailService.sent[1]!.code;
    const result = await second.verifyOtp("hello@example.com", secondCode);

    expect(result.isNewUser).toBe(false);
    expect(result.user.id).toBe(first.user.id);
  });
});

describe("OtpService.resendCooldownRemaining", () => {
  it("reports the remaining cooldown", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const { service } = createService(clock);

    await service.requestOtp("hello@example.com");
    expect(await service.resendCooldownRemaining("hello@example.com")).toBe(60);

    clock.advance(30_000);
    expect(await service.resendCooldownRemaining("hello@example.com")).toBe(30);

    clock.advance(31_000);
    expect(await service.resendCooldownRemaining("hello@example.com")).toBe(0);
  });
});
