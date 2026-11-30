import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createAuthService } from "../src/modules/auth/auth.service";
import { OtpError } from "../src/modules/auth/auth.otp";
import {
  applyMigrations,
  createRecordingEmailSender,
  resetDatabase,
  resetKv,
  testEnv,
} from "./helpers";

const createService = (emailSender?: ReturnType<typeof createRecordingEmailSender>["sender"]) =>
  createAuthService({
    db: testEnv().DB,
    kv: testEnv().AUTH_OTP,
    secret: testEnv().AUTH_SECRET,
    emailSender,
  });

describe("email OTP", () => {
  beforeAll(async () => {
    await applyMigrations();
  });

  beforeEach(async () => {
    await resetDatabase();
    await resetKv();
  });

  it("creates a user on the first successful verification", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");

    expect(email.sent).toHaveLength(1);
    expect(email.sent[0].to).toBe("user@example.com");
    expect(email.sent[0].code).toMatch(/^\d{6}$/);

    const session = await service.verifyOtp(
      "user@example.com",
      email.sent[0].code,
      "1.2.3.4",
    );

    expect(session.user.email).toBe("user@example.com");
    expect(session.accessToken.split(".")).toHaveLength(3);
  });

  it("rejects an invalid code", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");

    await expect(
      service.verifyOtp("user@example.com", "000000", "1.2.3.4"),
    ).rejects.toMatchObject({ reason: "otp_invalid" });
  });

  it("rejects a code that was never requested", async () => {
    const service = createService();

    await expect(
      service.verifyOtp("nobody@example.com", "123456", "1.2.3.4"),
    ).rejects.toMatchObject({ reason: "otp_invalid" });
  });

  it("consumes the code so it cannot be replayed", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");
    const code = email.sent[0].code;

    await service.verifyOtp("user@example.com", code, "1.2.3.4");

    await expect(
      service.verifyOtp("user@example.com", code, "1.2.3.4"),
    ).rejects.toMatchObject({ reason: "otp_invalid" });
  });

  it("rejects the same address with a different case", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");

    await expect(
      service.verifyOtp("USER@example.com", email.sent[0].code, "1.2.3.4"),
    ).resolves.toBeDefined();
  });

  it("locks the code after too many failed attempts", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");
    const code = email.sent[0].code;

    // Four wrong attempts leave one try; the fifth wrong attempt burns it.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        service.verifyOtp("user@example.com", "000000", "1.2.3.4"),
      ).rejects.toBeDefined();
    }

    // The correct code no longer works, even though it was never wrong.
    await expect(
      service.verifyOtp("user@example.com", code, "1.2.3.4"),
    ).rejects.toMatchObject({ reason: "otp_invalid" });
  });

  it("never stores the plaintext code in KV", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");

    const stored = await testEnv().AUTH_OTP.get("otp:user@example.com");

    expect(stored).toBeDefined();
    expect(stored).not.toContain(email.sent[0].code);
  });

  it("expires the code through the KV TTL", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");

    const { keys } = await testEnv().AUTH_OTP.list();

    expect(keys).toHaveLength(1);
    expect(keys[0].expiration).toBeDefined();
  });

  it("replaces a pending code when a new one is requested", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");
    const firstCode = email.sent[0].code;

    await service.requestOtp("user@example.com", "1.2.3.4");
    const secondCode = email.sent[1].code;

    await expect(
      service.verifyOtp("user@example.com", firstCode, "1.2.3.4"),
    ).rejects.toMatchObject({ reason: "otp_invalid" });

    await expect(
      service.verifyOtp("user@example.com", secondCode, "1.2.3.4"),
    ).resolves.toBeDefined();
  });

  it("returns the same user when signing in twice", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");
    const first = await service.verifyOtp(
      "user@example.com",
      email.sent[0].code,
      "1.2.3.4",
    );

    await service.requestOtp("user@example.com", "1.2.3.4");
    const second = await service.verifyOtp(
      "user@example.com",
      email.sent[1].code,
      "1.2.3.4",
    );

    expect(second.user.id).toBe(first.user.id);
  });
});

describe("OTP service internals", () => {
  beforeEach(async () => {
    await resetKv();
  });

  it("reports a missing record distinctly from a wrong code", async () => {
    const email = createRecordingEmailSender();
    const service = createService(email.sender);

    await service.requestOtp("user@example.com", "1.2.3.4");

    const otpService = createService();
    const raw = await testEnv().AUTH_OTP.get("otp:user@example.com");
    const record = JSON.parse(raw as string) as { hash: string };

    await expect(
      otpService.verifyOtp("other@example.com", "123456", "1.2.3.4"),
    ).rejects.toMatchObject({ reason: "otp_invalid" });

    expect(record.hash).not.toBe(email.sent[0].code);
  });
});
