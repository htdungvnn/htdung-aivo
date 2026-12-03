import type { BodyState } from "@aivo/types";

import type { HealthRepository } from "../../db/types";
import type { HealthSnapshotService } from "./health-snapshot.service";

/** The readers the body state may come from. */
export type BodyStateReaders = {
  /**
   * The materialized snapshot service, when the health feature is on.
   *
   * It is the reader that repairs a state older than the last session.
   */
  service: HealthSnapshotService | null;
  /**
   * The plain repository, used when the service is absent.
   */
  repository: HealthRepository | null;
};

/**
 * The body state of a user, at the moment of the last event.
 *
 * A user whose sessions predate the last write has no current state, so the
 * service computes it on the spot: the screen must show what the user
 * actually did. The health feature is optional, so a deployment without it
 * falls back to the plain read of the repository instead of owning that
 * policy in a route of another feature.
 *
 * @returns The body state, or `null` when no state exists for the user.
 */
export async function readBodyState(
  readers: BodyStateReaders,
  userId: string,
): Promise<BodyState | null> {
  if (readers.service) {
    const snapshot = await readers.service.ensureLatest(userId);

    return snapshot?.bodyState ?? null;
  }

  const row = (await readers.repository?.findLatestSnapshot(userId)) ?? null;

  return row?.bodyState ?? null;
}
