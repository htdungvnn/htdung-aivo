import { toLocalDateKey } from "@aivo/analytics";
import type { BodyMeasurementInput } from "@aivo/validation";

import type { BodyRepository, BodyWeightMeasurementRow } from "../../db/types";
import type { HealthSnapshotRecomputer } from "../health/health-snapshot.recomputer";

/**
 * The dependencies of the body service.
 */
export type BodyServiceDependencies = {
  repository: BodyRepository;
  /** The moment the service considers to be now. */
  now: () => Date;
  /** The generator of the identifiers of the server. */
  generateId: () => string;
  /**
   * The recomputer of the materialized health state.
   *
   * It is optional so that the service stays usable without the health
   * feature.
   */
  healthSnapshot?: HealthSnapshotRecomputer | null;
};

/**
 * The service of the body measurements.
 *
 * The body feature owns the history of the weight of the user. The service
 * stores the measurements and reads them back; it never calculates an
 * analytics, because that is the job of the analysis feature.
 */
export class BodyService {
  private readonly repository: BodyRepository;
  private readonly now: () => Date;
  private readonly generateId: () => string;
  private readonly healthSnapshot: HealthSnapshotRecomputer | null;

  constructor(dependencies: BodyServiceDependencies) {
    this.repository = dependencies.repository;
    this.now = dependencies.now;
    this.generateId = dependencies.generateId;
    this.healthSnapshot = dependencies.healthSnapshot ?? null;
  }

  /**
   * Store a measurement of the body.
   *
   * The upload is idempotent on the moment of the measurement: the same
   * measurement sent twice updates the existing one instead of creating a
   * second one.
   */
  async createMeasurement(
    userId: string,
    input: BodyMeasurementInput,
  ): Promise<BodyWeightMeasurementRow> {
    const row = await this.repository.createMeasurement({
      id: this.generateId(),
      userId,
      weightKg: input.weightKg,
      bodyFatPercent: input.bodyFatPercent ?? null,
      waistCm: input.waistCm ?? null,
      measuredAt: input.measuredAt,
      now: this.now().toISOString(),
    });

    // The state of the user is recomputed right after the event: the target,
    // the balance and the recovery read the same numbers everywhere.
    await this.healthSnapshot?.recomputeQuietly(userId, "BODY_MEASURED");

    return row;
  }

  /**
   * The measurements of the user.
   */
  async listMeasurements(
    userId: string,
    from: string | null,
    to: string | null,
    limit: number | null,
  ): Promise<BodyWeightMeasurementRow[]> {
    return this.repository.listMeasurements(userId, from, to, limit);
  }

  /**
   * The oldest measurement of the user.
   */
  async findOldestMeasurement(
    userId: string,
  ): Promise<BodyWeightMeasurementRow | null> {
    return this.repository.findOldestMeasurement(userId);
  }
}

/**
 * The day a measurement belongs to, in the timezone of the user.
 *
 * The day is never the day of the server: a measurement taken at eight in the
 * evening in Ho Chi Minh belongs to that day, even when the server is still
 * on the previous one.
 */
export function measurementDay(measuredAt: string, timeZone: string): string {
  return toLocalDateKey(new Date(measuredAt), timeZone);
}