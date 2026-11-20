import type { ReferralSummary } from "@aivo/types";

import type { ReferralRepository } from "../../db/repositories/referral.repository";
import { generateToken } from "../auth/crypto";

import { subscriptionErrors } from "./billing.errors";

/**
 * The rules of the referral program.
 *
 * The friend who redeems a code gets three more days of the trial, and the
 * inviter gets one day of access, up to thirty rewarded invitations.
 */
export const REFERRAL_RULES = {
  inviteeDays: 3,
  inviterDays: 1,
  maxInviterRewards: 30,
  /** How long after the start of the trial a code can still be redeemed. */
  redeemWindowDays: 14,
} as const;

export type ReferralRules = {
  inviteeDays: number;
  inviterDays: number;
  maxInviterRewards: number;
  redeemWindowDays: number;
};

/**
 * The letters of a code. The letters that are easy to confuse (0 and O, 1,
 * I and L) are left out, because a code is also read aloud and typed.
 */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

/** Draw a random invite code. */
export function drawReferralCode(): string {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);

  return Array.from(
    bytes,
    (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length],
  ).join("");
}

export type ReferralServiceDependencies = {
  repository: ReferralRepository;
  now: () => Date;
  rules?: ReferralRules;
  drawCode?: () => string;
};

/**
 * The referral program.
 *
 * A code can only be redeemed by a user whose trial AIVO granted, within the
 * window after its start. The trial is bound to the account, the identities
 * and the emails of the user, so a second account of the same person never
 * gets a trial and can therefore never redeem a code of their own.
 */
export class ReferralService {
  private readonly repository: ReferralRepository;
  private readonly now: () => Date;
  private readonly rules: ReferralRules;
  private readonly drawCode: () => string;

  constructor(dependencies: ReferralServiceDependencies) {
    this.repository = dependencies.repository;
    this.now = dependencies.now;
    this.rules = dependencies.rules ?? REFERRAL_RULES;
    this.drawCode = dependencies.drawCode ?? drawReferralCode;
  }

  /**
   * The invite code of a user. It is created the first time it is asked.
   */
  async codeOf(userId: string): Promise<string> {
    const existing = await this.repository.findCodeByUser(userId);
    if (existing) {
      return existing.code;
    }

    // A collision is very unlikely; a few draws are always enough.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const inserted = await this.repository.insertCode({
        userId,
        code: this.drawCode(),
        createdAt: this.now().toISOString(),
      });

      const stored = await this.repository.findCodeByUser(userId);
      if (stored) {
        return stored.code;
      }

      if (inserted) {
        break;
      }
    }

    throw subscriptionErrors.internal();
  }

  /**
   * The state of the referral program for a user.
   */
  async summary(userId: string): Promise<ReferralSummary> {
    const [code, counts, redemption, trialStartedAt] = await Promise.all([
      this.codeOf(userId),
      this.repository.countInvites(userId),
      this.repository.findByInvitee(userId),
      this.repository.findTrialStartedAt(userId),
    ]);

    const redeemUntil = trialStartedAt
      ? this.redeemDeadline(trialStartedAt).toISOString()
      : null;

    return {
      code,
      inviteeDays: this.rules.inviteeDays,
      inviterDays: this.rules.inviterDays,
      maxRewards: this.rules.maxInviterRewards,
      invited: counts.invited,
      rewarded: counts.rewarded,
      rewardedDays: counts.rewardedDays,
      redeemed: redemption !== null,
      canRedeem:
        redemption === null &&
        redeemUntil !== null &&
        new Date(redeemUntil).getTime() > this.now().getTime(),
      redeemUntil,
    };
  }

  /**
   * Redeem the code of a friend.
   */
  async redeem(userId: string, rawCode: string): Promise<ReferralSummary> {
    const code = rawCode.trim().toUpperCase();
    const owner = await this.repository.findCode(code);

    if (!owner) {
      throw subscriptionErrors.referralCodeInvalid();
    }

    if (owner.userId === userId) {
      throw subscriptionErrors.referralSelf();
    }

    if (await this.repository.findByInvitee(userId)) {
      throw subscriptionErrors.referralAlreadyRedeemed();
    }

    const trialStartedAt = await this.repository.findTrialStartedAt(userId);
    const now = this.now();

    if (
      trialStartedAt === null ||
      this.redeemDeadline(trialStartedAt).getTime() <= now.getTime()
    ) {
      throw subscriptionErrors.referralNotEligible();
    }

    // Two friends never reward each other in both directions.
    if (await this.repository.isMutual(userId, owner.userId)) {
      throw subscriptionErrors.referralNotEligible();
    }

    const stored = await this.repository.redeem({
      id: generateToken(16),
      inviteeUserId: userId,
      inviterUserId: owner.userId,
      code,
      inviteeDays: this.rules.inviteeDays,
      inviterDays: this.rules.inviterDays,
      maxInviterRewards: this.rules.maxInviterRewards,
      inviterSubscriptionId: generateToken(16),
      now: now.toISOString(),
    });

    if (!stored || stored.inviteeUserId !== userId) {
      // A concurrent request of the same user redeemed a code first.
      throw subscriptionErrors.referralAlreadyRedeemed();
    }

    return this.summary(userId);
  }

  private redeemDeadline(trialStartedAt: string): Date {
    return new Date(
      new Date(trialStartedAt).getTime() +
        this.rules.redeemWindowDays * 86_400_000,
    );
  }
}
