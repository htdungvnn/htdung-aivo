import type { HealthSnapshotTrigger } from "@aivo/types";

/**
 * The recomputer of the materialized health state.
 *
 * The interface is the boundary between the domains that produce an event
 * and the health feature that concludes it. Every service that triggers a
 * recomputation depends on the interface, never on the service, so the
 * wiring stays at the edge of the application and the domains stay
 * independent of each other.
 */
export type HealthSnapshotRecomputer = {
  /**
   * Recompute the state of a user and never fail the event.
   *
   * A meal, a session and a measurement are the events. A failure of the
   * snapshot is a failure of the summary, not of the event, so the error is
   * swallowed and the event succeeds.
   */
  recomputeQuietly(
    userId: string,
    trigger: HealthSnapshotTrigger,
  ): Promise<void>;
};
