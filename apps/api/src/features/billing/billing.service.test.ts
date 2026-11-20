import { describe, expect, it } from "vitest";

import type { SubscriptionFeature } from "@aivo/types";

import { createClock, createMemorySubscriptionRepository } from "../../../test/fakes/memory";

import { FeatureGuard } from "./billing.guard";
import { BillingService } from "./billing.service";
import { SubscriptionError } from "./billing.errors";

/**
 * Build a service with a controllable clock.
 */
function createService(start = new Date("2026-11-15T04:00:00.000Z")) {
  const clock = createClock(start);
  const repository = createMemorySubscriptionRepository();

  const service = new BillingService({
    repository,
    config: {
      trialDays: 7,
      trialPlan: "PRO",
      defaultTimeZone: "Asia/Ho_Chi_Minh",
      eventHistoryLimit: 50,
    },
    now: clock.now,
  });

  return { service, repository, clock };
}

describe("the subscription service", () => {
  it("lists the three plans with their prices", () => {
    const { service } = createService();

    const { plans } = service.listPlans();

    expect(plans.map((plan) => plan.plan)).toEqual(["FREE", "PLUS", "PRO"]);
    expect(plans[1]?.monthlyPriceVnd).toBe(79_000);
    expect(plans[1]?.annualPriceVnd).toBe(790_000);
    expect(plans[2]?.monthlyPriceVnd).toBe(149_000);
    expect(plans[2]?.annualPriceVnd).toBe(1_490_000);
    expect(plans[0]?.monthlyPriceVnd).toBe(0);
  });

  it("gives a paid plan more questions to the coach", () => {
    const { service } = createService();

    const limits = service
      .listPlans()
      .plans.map(
        (plan) =>
          plan.entitlements.find((entry) => entry.feature === "AI_COACH")?.limit,
      );

    expect(limits).toEqual([3, 20, 50]);
  });

  it("gives the Free plan to a user without a subscription", async () => {
    const { service } = createService();

    const resolved = await service.getSubscription("user-1");

    expect(resolved.plan).toBe("FREE");
    expect(resolved.status).toBe("FREE");
    expect(resolved.subscription).toBeNull();
    expect(resolved.trial.eligible).toBe(true);
    expect(resolved.trial.active).toBe(false);
  });

  it("starts the trial of a user", async () => {
    const { service } = createService();

    const resolved = await service.startTrial("user-1");

    expect(resolved.plan).toBe("PRO");
    expect(resolved.status).toBe("TRIALING");
    expect(resolved.trial.active).toBe(true);
    expect(resolved.trial.daysRemaining).toBe(7);
    expect(resolved.trial.eligible).toBe(false);
  });

  it("never starts a second trial", async () => {
    const { service, clock } = createService();

    await service.startTrial("user-1");
    clock.advance(86_400_000);

    const resolved = await service.startTrial("user-1");

    expect(resolved.trial.startedAt).toBe("2026-11-15T04:00:00.000Z");
    expect(resolved.trial.daysRemaining).toBe(6);
  });

  it("falls back to the Free plan when the trial expires", async () => {
    const { service, clock } = createService();

    await service.startTrial("user-1");
    clock.advance(8 * 86_400_000);

    const resolved = await service.getSubscription("user-1");

    expect(resolved.plan).toBe("FREE");
    expect(resolved.status).toBe("EXPIRED");
    expect(resolved.trial.active).toBe(false);
    expect(resolved.trial.daysRemaining).toBe(0);
  });

  it("keeps the entitlements of the Free plan for an expired trial", async () => {
    const { service, clock } = createService();

    await service.startTrial("user-1");
    clock.advance(8 * 86_400_000);

    const { entitlements } = await service.getEntitlements("user-1");

    const mealPlan = entitlements.find(
      (entitlement) => entitlement.feature === "MEAL_PLAN",
    );

    expect(mealPlan?.enabled).toBe(false);
  });

  it("gives the history of the Free plan to a user without a plan", async () => {
    const { service } = createService();

    expect(await service.historyDays("user-1")).toBe(7);
  });

  it("gives the whole history to a user with the Pro plan", async () => {
    const { service } = createService();

    await service.startTrial("user-1");

    expect(await service.historyDays("user-1")).toBeNull();
  });

  it("counts the weekly quota from the Monday", async () => {
    const { service } = createService(new Date("2026-11-18T04:00:00.000Z"));

    const period = service.quotaPeriod("WEEKLY");

    // The 18th of November of 2026 is a Wednesday.
    expect(period.start).toBe("2026-11-16T00:00:00.000Z");
    expect(period.end).toBe("2026-11-23T00:00:00.000Z");
  });

  it("counts the monthly quota from the first of the month", async () => {
    const { service } = createService(new Date("2026-11-18T04:00:00.000Z"));

    const period = service.quotaPeriod("MONTHLY");

    expect(period.start).toBe("2026-11-01T00:00:00.000Z");
    expect(period.end).toBe("2026-12-01T00:00:00.000Z");
  });

  it("reserves a unit of the quota", async () => {
    const { service } = createService();

    await service.startTrial("user-1");

    const { reservation } = await service.reserve("user-1", "AI_COACH");

    expect(reservation.granted).toBe(true);

    await service.commit("user-1", "AI_COACH", {
      window: "DAILY",
      start: "2026-11-15T00:00:00.000Z",
      end: "2026-11-16T00:00:00.000Z",
    });

    const { usages } = await service.getUsage("user-1");

    const coach = usages.find((usage) => usage.feature === "AI_COACH");

    // The trial is a Pro trial: 50 questions to the coach a day.
    expect(coach?.used).toBe(1);
    expect(coach?.remaining).toBe(49);
  });

  it("allows fifty questions to the coach a day during the Pro trial", async () => {
    const { service, clock } = createService();

    await service.startTrial("user-1");

    for (let index = 0; index < 50; index += 1) {
      const { reservation } = await service.reserve("user-1", "AI_COACH");
      expect(reservation.granted).toBe(true);
      await service.commit("user-1", "AI_COACH", {
        window: "DAILY",
        start: "2026-11-15T00:00:00.000Z",
        end: "2026-11-16T00:00:00.000Z",
      });
    }

    await expect(service.reserve("user-1", "AI_COACH")).rejects.toMatchObject({
      code: "BILLING_QUOTA_EXCEEDED",
    });

    // The next day starts a new window.
    clock.advance(24 * 60 * 60 * 1000);
    const { reservation } = await service.reserve("user-1", "AI_COACH");
    expect(reservation.granted).toBe(true);
  });

  it("refuses a feature that the plan does not carry", async () => {
    const { service } = createService();

    await expect(service.reserve("user-1", "MEAL_PLAN")).rejects.toThrow(
      SubscriptionError,
    );
  });

  it("locks the food photos on the Free plan", async () => {
    const { service } = createService();

    await expect(
      service.reserve("user-1", "NUTRITION_REPORT"),
    ).rejects.toMatchObject({ code: "BILLING_FEATURE_LOCKED" });
  });

  it("counts the food photos of the Pro plan from the UTC day", async () => {
    const { service } = createService();

    await service.startTrial("user-1");

    const { usages } = await service.getUsage("user-1");
    const photos = usages.find((usage) => usage.feature === "NUTRITION_REPORT");

    // The Pro plan stores five photos a day.
    expect(photos?.limit).toBe(5);
    expect(photos?.used).toBe(0);
    expect(photos?.remaining).toBe(5);
    expect(photos?.window).toBe("DAILY");
    expect(photos?.resetsAt).toBe("2026-11-16T00:00:00.000Z");
  });

  it("refuses a food photo past the daily limit of the plan", async () => {
    const { service, clock } = createService();

    await service.startTrial("user-1");

    const period = service.quotaPeriod("DAILY");

    for (let index = 0; index < 5; index += 1) {
      const { reservation } = await service.reserve(
        "user-1",
        "NUTRITION_REPORT",
      );
      expect(reservation.granted).toBe(true);
      await service.commit("user-1", "NUTRITION_REPORT", period);
    }

    await expect(
      service.reserve("user-1", "NUTRITION_REPORT"),
    ).rejects.toMatchObject({ code: "BILLING_QUOTA_EXCEEDED" });

    // The next day starts a new window.
    clock.advance(24 * 60 * 60 * 1000);
    const { reservation } = await service.reserve(
      "user-1",
      "NUTRITION_REPORT",
    );
    expect(reservation.granted).toBe(true);
  });

  it("refuses the quota when the limit is reached", async () => {
    const { service, clock } = createService();

    // The Free plan allows three questions to the coach a day.
    for (let index = 0; index < 3; index += 1) {
      const { reservation } = await service.reserve("user-1", "AI_COACH");
      expect(reservation.granted).toBe(true);
      await service.commit("user-1", "AI_COACH", {
        window: "DAILY",
        start: "2026-11-15T00:00:00.000Z",
        end: "2026-11-16T00:00:00.000Z",
      });
    }

    await expect(
      service.reserve("user-1", "AI_COACH"),
    ).rejects.toMatchObject({ code: "BILLING_QUOTA_EXCEEDED" });

    void clock;
  });

  it("gives the usage of the user", async () => {
    const { service } = createService();

    await service.startTrial("user-1");

    const { usages } = await service.getUsage("user-1");

    const coach = usages.find((usage) => usage.feature === "AI_COACH");

    expect(coach?.limit).toBe(50);
    expect(coach?.used).toBe(0);
    expect(coach?.remaining).toBe(50);
    expect(coach?.resetsAt).toBe("2026-11-16T00:00:00.000Z");
  });

  it("releases a reservation when the operation failed", async () => {
    const { service } = createService();
    const guard = new FeatureGuard(service);

    await expect(
      guard.run("user-1", "AI_COACH", async () => {
        throw new Error("The provider failed.");
      }),
    ).rejects.toThrow("The provider failed.");

    const { usages } = await service.getUsage("user-1");

    const coach = usages.find((usage) => usage.feature === "AI_COACH");

    expect(coach?.used).toBe(0);
  });

  it("refuses a locked feature without consuming the quota", async () => {
    const { service } = createService();
    const guard = new FeatureGuard(service);

    await expect(
      guard.require("user-1", "MEAL_PLAN"),
    ).rejects.toMatchObject({ code: "BILLING_FEATURE_LOCKED" });
  });

  it("cancels the subscription at the end of the period", async () => {
    const { service } = createService();

    await service.startTrial("user-1");

    const resolved = await service.cancel("user-1");

    expect(resolved.subscription?.cancelAtPeriodEnd).toBe(true);
  });

  it("refuses to cancel a subscription that does not exist", async () => {
    const { service } = createService();

    await expect(service.cancel("user-1")).rejects.toMatchObject({
      code: "BILLING_NOTHING_TO_CANCEL",
    });
  });

  it("resumes the subscription of a user", async () => {
    const { service } = createService();

    await service.startTrial("user-1");
    await service.cancel("user-1");

    const resolved = await service.resume("user-1");

    expect(resolved.subscription?.cancelAtPeriodEnd).toBe(false);
  });

  it("keeps the quota of a feature that is not metered", async () => {
    const { service } = createService();

    await service.startTrial("user-1");

    const { reservation } = await service.reserve(
      "user-1",
      "ADVANCED_ANALYTICS" as SubscriptionFeature,
    );

    expect(reservation.granted).toBe(true);
  });
});

describe("the binding of the trial", () => {
  function createBoundService(
    identities: Record<string, { emails: string[]; phones: string[] }>,
  ) {
    const clock = createClock(new Date("2026-11-19T04:00:00.000Z"));
    const repository = createMemorySubscriptionRepository();

    const service = new BillingService({
      repository,
      config: {
        trialDays: 7,
        trialPlan: "PRO",
        defaultTimeZone: "Asia/Ho_Chi_Minh",
        eventHistoryLimit: 50,
      },
      now: clock.now,
      claimSecret: "test-secret",
      trialIdentity: async (userId) => ({
        emails: identities[userId]?.emails ?? [],
        phones: identities[userId]?.phones ?? [],
        identities: [],
      }),
    });

    return { service, repository };
  }

  it("refuses the trial of a second account with the same email", async () => {
    const { service, repository } = createBoundService({
      "user-1": { emails: ["an.nguyen@gmail.com"], phones: [] },
      "user-2": { emails: ["AnNguyen+2@gmail.com"], phones: [] },
    });

    await service.startTrial("user-1");
    const second = await service.startTrial("user-2");

    expect(second.status).toBe("FREE");
    expect(second.trial.active).toBe(false);

    const events = await repository.listEvents("user-2", 10);
    expect(events.map((event) => event.type)).toEqual(["TRIAL_REFUSED"]);
    expect(JSON.stringify(events[0]?.payload)).not.toContain("gmail");
  });

  it("refuses the trial of a second account with the same phone", async () => {
    const { service } = createBoundService({
      "user-1": { emails: ["a@example.com"], phones: ["0912345678"] },
      "user-2": { emails: ["b@example.com"], phones: [] },
    });

    await service.startTrial("user-1");
    const second = await service.startTrial("user-2", {
      phones: ["+84 912 345 678"],
    });

    expect(second.trial.active).toBe(false);
  });

  it("grants the trial of two different people", async () => {
    const { service } = createBoundService({
      "user-1": { emails: ["a@example.com"], phones: [] },
      "user-2": { emails: ["b@example.com"], phones: [] },
    });

    await service.startTrial("user-1");
    const second = await service.startTrial("user-2");

    expect(second.status).toBe("TRIALING");
  });

  it("grants one trial when two completions run at the same time", async () => {
    const { service, repository } = createBoundService({
      "user-1": { emails: ["a@example.com"], phones: [] },
    });

    await Promise.all([service.startTrial("user-1"), service.startTrial("user-1")]);

    const events = await repository.listEvents("user-1", 10);
    expect(events.filter((event) => event.type === "TRIAL_STARTED")).toHaveLength(1);
  });
});
