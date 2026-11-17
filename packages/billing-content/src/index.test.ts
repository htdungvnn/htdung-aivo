import { describe, expect, it } from "vitest";

import type { Entitlement, FeatureUsage, TrialState } from "@aivo/types";

import {
  PRICING_FEATURES,
  allowsFeature,
  entitlementLimitCopy,
  entitlementRows,
  formatPrice,
  pricingRows,
  lockedFeatures,
  paywallMessageKey,
  paywallReason,
  planLabel,
  statusKey,
  subscriptionSummary,
  trialPresentation,
  unlockedFeatures,
  usageRows,
} from "./index";

const FREE_ENTITLEMENTS: Entitlement[] = [
  { feature: "AI_COACH", enabled: true, limit: 10, window: "WEEKLY" },
  { feature: "MEAL_PLAN", enabled: false, limit: null, window: "MONTHLY" },
  { feature: "AI_EXPLANATION", enabled: true, limit: null, window: "NONE" },
];

function trial(overrides: Partial<TrialState> = {}): TrialState {
  return {
    eligible: false,
    active: false,
    startedAt: null,
    endsAt: null,
    daysRemaining: null,
    trialDays: 7,
    ...overrides,
  };
}

describe("planLabel", () => {
  it("names the three plans", () => {
    expect(planLabel("FREE")).toBe("AIVO Free");
    expect(planLabel("PLUS")).toBe("AIVO Plus");
    expect(planLabel("PRO")).toBe("AIVO Pro");
  });
});

describe("formatPrice", () => {
  it("writes a price the way a Vietnamese price is read", () => {
    expect(formatPrice(79000)).toBe("79.000đ");
  });

  it("writes a free plan without a currency", () => {
    expect(formatPrice(0)).toBe("0đ");
  });
});

describe("statusKey", () => {
  it("names every status", () => {
    expect(statusKey("FREE")).toBe("subscription.status.free");
    expect(statusKey("TRIALING")).toBe("subscription.status.trialing");
    expect(statusKey("ACTIVE")).toBe("subscription.status.active");
    expect(statusKey("PAST_DUE")).toBe("subscription.status.past_due");
    expect(statusKey("CANCELED")).toBe("subscription.status.canceled");
    expect(statusKey("EXPIRED")).toBe("subscription.status.expired");
  });
});

describe("trialPresentation", () => {
  it("reports a running trial first", () => {
    const presentation = trialPresentation(
      trial({ active: true, eligible: true, daysRemaining: 3 }),
    );

    expect(presentation.state).toBe("active");
    expect(presentation.daysRemaining).toBe(3);
    expect(presentation.messageKey).toBe("subscription.trial.active");
  });

  it("reports an available trial", () => {
    const presentation = trialPresentation(trial({ eligible: true }));

    expect(presentation.state).toBe("available");
    expect(presentation.daysRemaining).toBe(7);
    expect(presentation.messageKey).toBe("subscription.trial.available");
  });

  it("reports a trial that is over", () => {
    const presentation = trialPresentation(trial());

    expect(presentation.state).toBe("expired");
    expect(presentation.messageKey).toBe("subscription.trial.expired");
  });

  it("reports the absence of a trial when the server did not answer", () => {
    const presentation = trialPresentation(null);

    expect(presentation.state).toBe("unavailable");
    expect(presentation.messageKey).toBe(
      "subscription.trial.startsAfterOnboarding",
    );
  });
});

describe("entitlementRows", () => {
  it("keeps the order of the server", () => {
    const rows = entitlementRows(FREE_ENTITLEMENTS);

    expect(rows.map((row) => row.feature)).toEqual([
      "AI_COACH",
      "MEAL_PLAN",
      "AI_EXPLANATION",
    ]);
  });

  it("names a feature with the copy of the dictionary", () => {
    const rows = entitlementRows(FREE_ENTITLEMENTS);

    expect(rows[0]?.labelKey).toBe("subscription.feature.aiCoach");
  });

  it("leaves the key empty for a feature the dictionary does not mention", () => {
    const rows = entitlementRows([
      { feature: "UNKNOWN" as never, enabled: true, limit: null, window: "NONE" },
    ]);

    expect(rows[0]?.labelKey).toBeNull();
  });
});

describe("lockedFeatures", () => {
  it("names the features the plan does not carry", () => {
    expect(lockedFeatures(FREE_ENTITLEMENTS)).toEqual(["MEAL_PLAN"]);
  });
});

describe("unlockedFeatures", () => {
  it("names the features the plan carries", () => {
    expect(unlockedFeatures(FREE_ENTITLEMENTS)).toEqual([
      "AI_COACH",
      "AI_EXPLANATION",
    ]);
  });
});

describe("allowsFeature", () => {
  it("allows a feature the plan carries", () => {
    expect(allowsFeature(FREE_ENTITLEMENTS, "AI_COACH")).toBe(true);
  });

  it("refuses a feature the plan does not carry", () => {
    expect(allowsFeature(FREE_ENTITLEMENTS, "MEAL_PLAN")).toBe(false);
  });
});

describe("usageRows", () => {
  const usages: FeatureUsage[] = [
    {
      feature: "AI_COACH",
      window: "WEEKLY",
      used: 3,
      limit: 10,
      remaining: 7,
      resetsAt: "2026-11-20T00:00:00.000Z",
    },
    {
      feature: "AI_EXPLANATION",
      window: "NONE",
      used: 4,
      limit: null,
      remaining: null,
      resetsAt: "2026-11-20T00:00:00.000Z",
    },
  ];

  it("leaves out a feature without a quota", () => {
    expect(usageRows(usages).map((row) => row.feature)).toEqual(["AI_COACH"]);
  });

  it("counts what is left", () => {
    const [row] = usageRows(usages);

    expect(row?.remaining).toBe(7);
    expect(row?.ratio).toBeCloseTo(0.3);
  });

  it("never goes below zero", () => {
    const [row] = usageRows([
      { ...usages[0]!, used: 20 },
    ]);

    expect(row?.remaining).toBe(0);
    expect(row?.ratio).toBe(1);
  });
});

describe("paywallReason", () => {
  it("reads the two codes of the paywall", () => {
    expect(paywallReason("BILLING_FEATURE_LOCKED")).toBe("featureLocked");
    expect(paywallReason("BILLING_QUOTA_EXCEEDED")).toBe("quotaExceeded");
  });

  it("refuses a code that is not a paywall code", () => {
    expect(paywallReason("BILLING_INTERNAL_ERROR")).toBeNull();
    expect(paywallReason(null)).toBeNull();
  });
});

describe("paywallMessageKey", () => {
  it("names the sentence of every reason", () => {
    expect(paywallMessageKey("featureLocked")).toBe(
      "subscription.error.featureLocked",
    );
    expect(paywallMessageKey("quotaExceeded")).toBe(
      "subscription.error.quotaExceeded",
    );
  });
});

describe("subscriptionSummary", () => {
  it("reads the plan, the status and the trial", () => {
    const summary = subscriptionSummary({
      effectivePlan: "PRO",
      effectiveStatus: "TRIALING",
      trial: trial({ active: true, daysRemaining: 2 }),
    });

    expect(summary?.planName).toBe("AIVO Pro");
    expect(summary?.statusKey).toBe("subscription.status.trialing");
    expect(summary?.trial.state).toBe("active");
  });

  it("refuses a missing subscription", () => {
    expect(subscriptionSummary(null)).toBeNull();
  });
});

describe("entitlementLimitCopy", () => {
  it("says a disabled feature is locked", () => {
    expect(
      entitlementLimitCopy({
        feature: "MEAL_PLAN",
        enabled: false,
        limit: null,
        window: "MONTHLY",
      }),
    ).toEqual({ key: "subscription.entitlements.locked" });
  });

  it("says an enabled feature without a limit is unlimited", () => {
    expect(
      entitlementLimitCopy({
        feature: "AI_EXPLANATION",
        enabled: true,
        limit: null,
        window: "NONE",
      }),
    ).toEqual({ key: "subscription.entitlements.unlimited" });
  });

  it.each([
    ["WEEKLY", "subscription.entitlements.perWeek"],
    ["MONTHLY", "subscription.entitlements.perMonth"],
    ["DAILY", "subscription.entitlements.perDay"],
  ] as const)("writes a %s quota with its window", (window, key) => {
    expect(
      entitlementLimitCopy({
        feature: "AI_COACH",
        enabled: true,
        limit: 10,
        window,
      }),
    ).toEqual({ key, values: { count: 10 } });
  });

  it("writes the history as a number of days, never as a daily quota", () => {
    // The history has no window: "7 / day" would read as seven uses a day.
    expect(
      entitlementLimitCopy({
        feature: "HISTORY_DAYS",
        enabled: true,
        limit: 7,
        window: "NONE",
      }),
    ).toEqual({
      key: "subscription.entitlements.historyDays",
      values: { count: 7 },
    });
  });

  it("writes a limit without a window as a plain count", () => {
    expect(
      entitlementLimitCopy({
        feature: "AI_COACH",
        enabled: true,
        limit: 5,
        window: "NONE",
      }),
    ).toEqual({ key: "subscription.entitlements.total", values: { count: 5 } });
  });
});

describe("pricingRows", () => {
  const entitlements: Entitlement[] = [
    { feature: "HISTORY_DAYS", enabled: true, limit: 7, window: "NONE" },
    { feature: "HEALTH_AI", enabled: true, limit: 10, window: "WEEKLY" },
    { feature: "AI_COACH", enabled: true, limit: 10, window: "WEEKLY" },
    { feature: "MEAL_PLAN", enabled: false, limit: null, window: "MONTHLY" },
  ];

  it("keeps the features a pricing card compares, in the order of the card", () => {
    expect(pricingRows(entitlements).map((row) => row.feature)).toEqual([
      "AI_COACH",
      "MEAL_PLAN",
      "HISTORY_DAYS",
    ]);
  });

  it("never lists the safety of the user as a paid feature", () => {
    expect(PRICING_FEATURES).not.toContain("HEALTH_AI");
  });

  it("keeps the values of the server", () => {
    const [coach] = pricingRows(entitlements);

    expect(coach).toMatchObject({ enabled: true, limit: 10, window: "WEEKLY" });
  });
});
