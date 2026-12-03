import type { AuthResult } from "@aivo/types";

import type { AuthRepository } from "../../db/types";
import type { AuthConfig } from "./auth.config";
import { authErrors } from "./auth.errors";
import { generateOtp, hashOtp, timingSafeEqual } from "./crypto";
import { IdentityService } from "./identity.service";
import type { EmailService } from "./email.service";
import { SessionService } from "./session.service";

export type OtpServiceContext = {
  config: AuthConfig;
  repository: AuthRepository;
  emailService: EmailService;
  now: () => Date;
};

/**
 * Email OTP authentication.
 *
 * Only a protected representation of the OTP is stored, the code expires, the
 * number of attempts is capped and a consumed code can never be reused.
 */
export class OtpService {
  private readonly sessions: SessionService;
  private readonly identities: IdentityService;

  constructor(private readonly ctx: OtpServiceContext) {
    this.sessions = new SessionService({
      config: ctx.config,
      repository: ctx.repository,
      now: ctx.now,
    });
    this.identities = new IdentityService({
      repository: ctx.repository,
      now: ctx.now,
    });
  }

  /**
   * Request an OTP for an email address.
   *
   * The caller must have already validated the email format and applied rate
   * limiting. The response is always generic: it never reveals whether the
   * account exists.
   *
   * The code is delivered before the challenge is stored. A failed delivery
   * therefore never leaves an active challenge behind, which would otherwise
   * block the user on the resend cooldown without a code ever arriving.
   */
  async requestOtp(email: string): Promise<void> {
    const now = this.ctx.now();
    const code = generateOtp();

    await this.ctx.emailService.sendOtp({
      email,
      code,
      expiresInMinutes: this.ctx.config.otpTtlMinutes,
    });

    await this.ctx.repository.createOtpChallenge({
      id: crypto.randomUUID(),
      email,
      codeHash: await hashOtp(this.ctx.config.sessionSecret, email, code),
      expiresAt: new Date(
        now.getTime() + this.ctx.config.otpTtlMinutes * 60_000,
      ).toISOString(),
      now: now.toISOString(),
    });
  }

  /**
   * Verify an OTP and create a session on success.
   *
   * @throws AuthError `OTP_INVALID`, `OTP_EXPIRED` or `OTP_ATTEMPTS_EXCEEDED`.
   */
  async verifyOtp(
    email: string,
    code: string,
  ): Promise<AuthResult & { token: string }> {
    const now = this.ctx.now();
    const challenge = await this.ctx.repository.findLatestOtpChallenge(email);

    if (!challenge) {
      throw authErrors.otpInvalid();
    }

    if (new Date(challenge.expiresAt).getTime() <= now.getTime()) {
      throw authErrors.otpExpired();
    }

    if (challenge.attempts >= this.ctx.config.otpMaxAttempts) {
      throw authErrors.otpAttemptsExceeded();
    }

    const expected = await hashOtp(this.ctx.config.sessionSecret, email, code);
    if (!timingSafeEqual(expected, challenge.codeHash)) {
      await this.ctx.repository.incrementOtpAttempts(
        challenge.id,
        this.ctx.config.otpMaxAttempts,
      );
      throw authErrors.otpInvalid();
    }

    // A challenge is single use: consume it before creating the session, and
    // refuse the verification when another request consumed it first. Two
    // correct codes submitted at the same time must mint one session, not two.
    const consumed = await this.ctx.repository.consumeOtpChallenge(
      challenge.id,
      now.toISOString(),
    );

    if (!consumed) {
      throw authErrors.otpInvalid();
    }

    const { user, isNewUser } = await this.identities.resolveForEmail(
      email,
      true,
    );
    const { session, token } = await this.sessions.create(user.id);

    return { user, session, isNewUser, token };
  }

  /**
   * Check whether a resend is allowed for an email address.
   *
   * @returns the number of seconds left on the resend cooldown, or 0 when a
   * resend is allowed.
   */
  async resendCooldownRemaining(email: string): Promise<number> {
    const challenge = await this.ctx.repository.findLatestOtpChallenge(email);
    if (!challenge) {
      return 0;
    }
    const createdAt = new Date(challenge.createdAt).getTime();
    const elapsedSeconds = Math.floor(
      (this.ctx.now().getTime() - createdAt) / 1000,
    );
    return Math.max(
      0,
      this.ctx.config.otpResendCooldownSeconds - elapsedSeconds,
    );
  }
}
