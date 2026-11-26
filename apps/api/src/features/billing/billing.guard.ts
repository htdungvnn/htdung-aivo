import type { SubscriptionFeature, SubscriptionPlan } from "@aivo/types";

import type { BillingService } from "./billing.service";
import { SubscriptionError, subscriptionErrors } from "./billing.errors";

/**
 * The guard of the paid features.
 *
 * The guard is the single place where a paid feature is checked. A feature
 * never decides on its own whether it is allowed to run, and a client never
 * decides it either: the guard resolves the entitlements of the user from
 * the server and refuses the operation with an upgrade error when the quota
 * is exhausted.
 *
 * The safety features never go through the quota: they are never paywalled.
 */
export class FeatureGuard {
  private readonly billing: BillingService;

  constructor(billing: BillingService) {
    this.billing = billing;
  }

  /**
   * Check that a feature is part of the plan of the user.
   *
   * The check is free: it never consumes the quota of the user.
   *
   * @throws SubscriptionError when the feature is not part of the plan.
   */
  async require(userId: string, feature: SubscriptionFeature): Promise<void> {
    const resolved = await this.billing.getSubscription(userId);
    const entitlement = resolved.entitlements.find(
      (candidate) => candidate.feature === feature,
    );

    if (!entitlement || !entitlement.enabled) {
      throw subscriptionErrors.featureLocked(feature);
    }
  }

  /**
   * Read whether a feature is part of the plan of the user.
   *
   * A feature that is not available is not an error when the caller has a
   * deterministic fallback: the fallback is the answer of the Free plan.
   */
  async isEnabled(
    userId: string,
    feature: SubscriptionFeature,
  ): Promise<boolean> {
    const resolved = await this.billing.getSubscription(userId);
    const entitlement = resolved.entitlements.find(
      (candidate) => candidate.feature === feature,
    );

    return entitlement?.enabled === true;
  }

  /**
   * Read the plan of the user.
   *
   * The plan is a product name, so a client can show it to the user. The
   * decision of what the plan allows is never read from it: that belongs to
   * the entitlements.
   */
  async planOf(userId: string): Promise<SubscriptionPlan> {
    const resolved = await this.billing.getSubscription(userId);

    return resolved.plan;
  }

  /**
   * Read the number of days of history the plan of the user may read.
   *
   * @returns The number of days, or `null` when the whole history is
   * readable.
   */
  async historyDays(userId: string): Promise<number | null> {
    return this.billing.historyDays(userId);
  }

  /**
   * Reserve one unit of the quota of a feature.
   *
   * The reservation is atomic, so two concurrent requests never both
   * succeed when the user is below the limit.
   *
   * @throws SubscriptionError when the feature is locked or the quota is
   * exhausted.
   */
  async reserve(
    userId: string,
    feature: SubscriptionFeature,
  ): Promise<{ feature: SubscriptionFeature; commit: () => Promise<void>; release: () => Promise<void> }> {
    const { period } = await this.billing.reserve(userId, feature);

    return {
      feature,
      commit: () => this.billing.commit(userId, feature, period),
      release: () => this.billing.release(userId, feature, period),
    };
  }

  /**
   * Run an operation inside a reservation of the quota.
   *
   * The reservation is committed when the operation succeeded and released
   * when it failed, so a failing provider call never costs the user a unit.
   */
  async run<T>(
    userId: string,
    feature: SubscriptionFeature,
    operation: () => Promise<T>,
  ): Promise<T> {
    const reservation = await this.reserve(userId, feature);

    try {
      const result = await operation();

      await reservation.commit();

      return result;
    } catch (error) {
      await reservation.release();

      throw error;
    }
  }
}

export { SubscriptionError, subscriptionErrors };
