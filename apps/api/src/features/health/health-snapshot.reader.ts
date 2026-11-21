import type { HealthSnapshot } from "@aivo/types";

/**
 * The reader of the materialized health state.
 *
 * The interface is the boundary between the domains that read the state and
 * the health feature that owns it. A domain that shows the state of the body
 * depends on the interface, never on the service, so the wiring stays at the
 * edge of the application and the domains stay independent of each other.
 */
export type HealthSnapshotReader = {
  /**
   * The state that is in force for a user.
   *
   * A user whose state was never written gets it computed on the spot: the
   * snapshot may predate the sessions of the user, and a screen that reads an
   * empty state would tell a user who trained for weeks that they never did.
   *
   * The read never fails: a state that cannot be computed answers `null`, and
   * the screen falls back to its own empty state.
   */
  ensureLatest(userId: string): Promise<HealthSnapshot | null>;
};
