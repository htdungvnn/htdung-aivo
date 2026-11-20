import type { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";

import { createSqliteD1, insertUser } from "../../../test/fakes/sqlite-d1";
import { createD1ReferralRepository } from "../../db/repositories/referral.repository";

import { ReferralService } from "./referral.service";

/**
 * The referral program, on the real SQL of the repository.
 *
 * The days are written by conditional statements of SQLite, so the test runs
 * them on the real engine with every migration applied.
 */

const NOW = new Date("2026-11-19T04:00:00.000Z");
const DAY = 86_400_000;

function iso(offsetDays: number): string {
  return new Date(NOW.getTime() + offsetDays * DAY).toISOString();
}

function insertSubscription(
  sqlite: DatabaseSync,
  userId: string,
  values: {
    plan: string;
    status: string;
    trialStartedAt?: string | null;
    trialEndsAt?: string | null;
    periodEndsAt?: string | null;
  },
) {
  sqlite
    .prepare(
      `INSERT INTO subscription
         (id, user_id, plan, status, trial_started_at, trial_ends_at,
          current_period_started_at, current_period_ends_at,
          cancel_at_period_end, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .run(
      `sub-${userId}`,
      userId,
      values.plan,
      values.status,
      values.trialStartedAt ?? null,
      values.trialEndsAt ?? null,
      values.trialStartedAt ?? null,
      values.periodEndsAt ?? values.trialEndsAt ?? null,
      NOW.toISOString(),
      NOW.toISOString(),
    );
}

/** A trial that AIVO granted, as `startTrial` records it. */
function grantTrial(sqlite: DatabaseSync, userId: string, startedDaysAgo = 0) {
  const startedAt = iso(-startedDaysAgo);
  insertSubscription(sqlite, userId, {
    plan: "PRO",
    status: "TRIALING",
    trialStartedAt: startedAt,
    trialEndsAt: iso(7 - startedDaysAgo),
  });
  sqlite
    .prepare(
      `INSERT INTO subscription_event (id, user_id, type, payload, created_at)
       VALUES (?, ?, 'TRIAL_STARTED', '{}', ?)`,
    )
    .run(`event-${userId}`, userId, startedAt);
}

function subscriptionOf(sqlite: DatabaseSync, userId: string) {
  return sqlite
    .prepare(
      `SELECT plan, status, trial_started_at, trial_ends_at,
              current_period_ends_at
       FROM subscription WHERE user_id = ?`,
    )
    .get(userId) as
    | {
        plan: string;
        status: string;
        trial_started_at: string | null;
        trial_ends_at: string | null;
        current_period_ends_at: string | null;
      }
    | undefined;
}

describe("the referral program", () => {
  let sqlite: DatabaseSync;
  let db: D1Database;
  let service: ReferralService;
  let codes: string[];

  beforeEach(() => {
    const created = createSqliteD1();
    sqlite = created.sqlite;
    db = created.db;
    for (const id of ["inviter", "friend", "other"]) {
      insertUser(sqlite, id, `${id}@example.com`);
    }
    codes = ["INVITE01", "FRIEND02", "OTHER003"];
    service = new ReferralService({
      repository: createD1ReferralRepository(created.db),
      now: () => NOW,
      drawCode: () => codes.shift() ?? "SPARE999",
    });
  });

  it("gives a user one code that never changes", async () => {
    const first = await service.codeOf("inviter");
    const second = await service.codeOf("inviter");

    expect(first).toBe("INVITE01");
    expect(second).toBe(first);
  });

  it("adds three days to the trial of the friend and one day to the inviter", async () => {
    const code = await service.codeOf("inviter");
    grantTrial(sqlite, "inviter", 2);
    grantTrial(sqlite, "friend");

    const summary = await service.redeem("friend", code.toLowerCase());

    expect(summary.redeemed).toBe(true);
    expect(subscriptionOf(sqlite, "friend")?.trial_ends_at).toBe(iso(10));
    expect(subscriptionOf(sqlite, "inviter")?.trial_ends_at).toBe(iso(6));

    const inviter = await service.summary("inviter");
    expect(inviter).toMatchObject({ invited: 1, rewarded: 1, rewardedDays: 1 });
  });

  it("gives an inviter whose trial ended one day of Pro from now", async () => {
    const code = await service.codeOf("inviter");
    insertSubscription(sqlite, "inviter", {
      plan: "PRO",
      status: "TRIALING",
      trialStartedAt: iso(-30),
      trialEndsAt: iso(-23),
    });
    grantTrial(sqlite, "friend");

    await service.redeem("friend", code);

    expect(subscriptionOf(sqlite, "inviter")).toMatchObject({
      plan: "PRO",
      status: "TRIALING",
      // The start of the trial is kept, so the trial is never granted again.
      trial_started_at: iso(-30),
      trial_ends_at: iso(1),
    });
  });

  it("makes the paid period of a paying inviter one day longer", async () => {
    const code = await service.codeOf("inviter");
    insertSubscription(sqlite, "inviter", {
      plan: "PLUS",
      status: "ACTIVE",
      periodEndsAt: iso(20),
    });
    grantTrial(sqlite, "friend");

    await service.redeem("friend", code);

    expect(subscriptionOf(sqlite, "inviter")).toMatchObject({
      plan: "PLUS",
      status: "ACTIVE",
      current_period_ends_at: iso(21),
    });
  });

  it("gives an inviter without a subscription a day of Pro", async () => {
    const code = await service.codeOf("inviter");
    grantTrial(sqlite, "friend");

    await service.redeem("friend", code);

    expect(subscriptionOf(sqlite, "inviter")).toMatchObject({
      plan: "PRO",
      status: "TRIALING",
      trial_ends_at: iso(1),
    });
  });

  it("never lets a user redeem a code twice", async () => {
    const code = await service.codeOf("inviter");
    const otherCode = await service.codeOf("other");
    grantTrial(sqlite, "friend");

    await service.redeem("friend", code);

    await expect(service.redeem("friend", otherCode)).rejects.toMatchObject({
      code: "BILLING_REFERRAL_ALREADY_REDEEMED",
    });
    expect(subscriptionOf(sqlite, "friend")?.trial_ends_at).toBe(iso(10));
  });

  it("refuses the code of the user", async () => {
    const code = await service.codeOf("friend");
    grantTrial(sqlite, "friend");

    await expect(service.redeem("friend", code)).rejects.toMatchObject({
      code: "BILLING_REFERRAL_SELF",
    });
  });

  it("refuses a code that does not exist", async () => {
    grantTrial(sqlite, "friend");

    await expect(service.redeem("friend", "NOPE0000")).rejects.toMatchObject({
      code: "BILLING_REFERRAL_CODE_INVALID",
    });
  });

  it("refuses a user whose trial AIVO did not grant", async () => {
    const code = await service.codeOf("inviter");
    // A second account of a person who already had a trial: it has no row
    // and no trial event.

    await expect(service.redeem("friend", code)).rejects.toMatchObject({
      code: "BILLING_REFERRAL_NOT_ELIGIBLE",
    });
    expect((await service.summary("friend")).canRedeem).toBe(false);
  });

  it("refuses a code after the window of fourteen days", async () => {
    const code = await service.codeOf("inviter");
    grantTrial(sqlite, "friend", 15);

    await expect(service.redeem("friend", code)).rejects.toMatchObject({
      code: "BILLING_REFERRAL_NOT_ELIGIBLE",
    });
  });

  it("never rewards two friends who invite each other", async () => {
    const inviterCode = await service.codeOf("inviter");
    const friendCode = await service.codeOf("friend");
    grantTrial(sqlite, "inviter");
    grantTrial(sqlite, "friend");

    await service.redeem("friend", inviterCode);

    await expect(service.redeem("inviter", friendCode)).rejects.toMatchObject({
      code: "BILLING_REFERRAL_NOT_ELIGIBLE",
    });
  });

  it("stops rewarding the inviter after the limit and keeps the gift of the friend", async () => {
    const capped = new ReferralService({
      repository: createD1ReferralRepository(db),
      now: () => NOW,
      rules: {
        inviteeDays: 3,
        inviterDays: 1,
        maxInviterRewards: 1,
        redeemWindowDays: 14,
      },
      drawCode: () => codes.shift() ?? "SPARE999",
    });
    const code = await capped.codeOf("inviter");
    grantTrial(sqlite, "inviter");
    grantTrial(sqlite, "friend");
    grantTrial(sqlite, "other");

    await capped.redeem("friend", code);
    await capped.redeem("other", code);

    expect(subscriptionOf(sqlite, "other")?.trial_ends_at).toBe(iso(10));
    expect(subscriptionOf(sqlite, "inviter")?.trial_ends_at).toBe(iso(8));
    expect(await capped.summary("inviter")).toMatchObject({
      invited: 2,
      rewarded: 1,
      rewardedDays: 1,
    });
  });
});
