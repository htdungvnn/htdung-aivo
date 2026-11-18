import { beforeEach, describe, expect, it } from "vitest";

import { createSqliteD1, insertUser } from "../../../test/fakes/sqlite-d1";
import type { SaveSubscriptionInput, SubscriptionRepository } from "../types";

import { createD1SubscriptionRepository } from "./subscription.repository";

const NOW = "2026-11-19T04:00:00.000Z";

const usage = {
  userId: "user-1",
  feature: "AI_COACH",
  window: "DAILY",
  windowStart: "2026-11-19T00:00:00.000Z",
  windowEnd: "2026-11-20T00:00:00.000Z",
  now: NOW,
};

function trialInput(userId: string, endsAt: string): SaveSubscriptionInput {
  return {
    id: `sub-${userId}-${endsAt}`,
    userId,
    plan: "PRO",
    status: "TRIALING",
    billingInterval: null,
    trialStartedAt: NOW,
    trialEndsAt: endsAt,
    currentPeriodStartedAt: NOW,
    currentPeriodEndsAt: endsAt,
    cancelAtPeriodEnd: false,
    priceVersion: "AIVO_PRO_V1",
    provider: null,
    providerCustomerId: null,
    providerSubscriptionId: null,
    now: NOW,
  };
}

describe("the D1 subscription repository", () => {
  let repository: SubscriptionRepository;

  beforeEach(() => {
    const { db, sqlite } = createSqliteD1();
    insertUser(sqlite, "user-1", "user-1@example.com");
    insertUser(sqlite, "user-2", "user-2@example.com");
    repository = createD1SubscriptionRepository(db);
  });

  it("stores an event of the subscription", async () => {
    const event = await repository.saveEvent({
      id: "event-1",
      userId: "user-1",
      type: "TRIAL_STARTED",
      providerEventId: null,
      plan: "PRO",
      status: "TRIALING",
      payload: { startsAt: NOW },
      now: NOW,
    });

    expect(event.id).toBe("event-1");
    expect(event.payload).toEqual({ startsAt: NOW });
  });

  it("records an event of a provider only once", async () => {
    const first = await repository.saveEvent({
      id: "event-1",
      userId: "user-1",
      type: "PAYMENT_SUCCEEDED",
      provider: "sepay",
      providerEventId: "txn-1",
      plan: "PLUS",
      status: "ACTIVE",
      payload: {},
      now: NOW,
    });

    const second = await repository.saveEvent({
      id: "event-2",
      userId: "user-1",
      type: "PAYMENT_SUCCEEDED",
      provider: "sepay",
      providerEventId: "txn-1",
      plan: "PLUS",
      status: "ACTIVE",
      payload: {},
      now: NOW,
    });

    expect(second.id).toBe(first.id);
    expect(await repository.listEvents("user-1", 10)).toHaveLength(1);
  });

  it("commits one unit and leaves the other reservations in flight", async () => {
    await repository.reserveUsage({ id: "u-1", ...usage, limit: 3 });
    await repository.reserveUsage({ id: "u-2", ...usage, limit: 3 });

    // The first request succeeds, the second one fails afterwards.
    await repository.commitUsage(usage);
    await repository.releaseUsage(usage);

    const row = await repository.findUsage("user-1", "AI_COACH", usage.windowStart);

    expect(row?.used).toBe(1);
    expect(row?.reserved).toBe(0);
  });

  it("grants the trial of a user only once", async () => {
    const first = await repository.startTrialOnce(
      trialInput("user-1", "2026-11-26T04:00:00.000Z"),
    );
    const second = await repository.startTrialOnce(
      trialInput("user-1", "2026-11-27T04:00:00.000Z"),
    );

    const stored = await repository.findSubscription("user-1");

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(stored?.trialEndsAt).toBe("2026-11-26T04:00:00.000Z");
  });

  it("never grants a trial on top of a paid subscription", async () => {
    await repository.saveSubscription({
      ...trialInput("user-1", "2026-12-19T04:00:00.000Z"),
      plan: "PLUS",
      status: "ACTIVE",
      trialStartedAt: null,
      trialEndsAt: null,
    });

    const granted = await repository.startTrialOnce(
      trialInput("user-1", "2026-11-26T04:00:00.000Z"),
    );

    expect(granted).toBe(false);
    expect((await repository.findSubscription("user-1"))?.status).toBe("ACTIVE");
  });

  it("claims a trial key for one user only", async () => {
    expect(await repository.claimTrialKeys("user-1", [
      { key: "email:abc", kind: "EMAIL" },
      { key: "account:user-1", kind: "ACCOUNT" },
    ], NOW)).toEqual({ conflict: false });

    expect(await repository.claimTrialKeys("user-1", [
      { key: "email:abc", kind: "EMAIL" },
    ], NOW)).toEqual({ conflict: false });

    expect(await repository.claimTrialKeys("user-2", [
      { key: "email:abc", kind: "EMAIL" },
      { key: "account:user-2", kind: "ACCOUNT" },
    ], NOW)).toEqual({ conflict: true });
  });
});
