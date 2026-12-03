import type {
  ExerciseSessionMetric,
  WorkoutSession,
  WorkoutSessionSummary,
} from "@aivo/types";
import type { WorkoutSessionUploadInput } from "@aivo/validation";

import type {
  CoachRepository,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../../db/types";
import type { HealthSnapshotRecomputer } from "../health/health-snapshot.recomputer";
import { coachErrors } from "./coach.errors";

/**
 * The dependencies of the session service.
 */
export type SessionServiceDependencies = {
  repository: CoachRepository;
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
  /**
   * The generator of the recommendations of the coach.
   *
   * It is optional so that the service stays usable without the coach
   * feature. When it is present, a session that was just stored produces
   * the recommendations the Coach screen shows.
   */
  recommendation?: CoachRecommendationGenerator | null;
};

/**
 * The generator of the recommendations of a session.
 *
 * The interface keeps the session service independent of the recommendation
 * service: the session stores the training, and the recommendation reasons
 * about it.
 */
export type CoachRecommendationGenerator = {
  /**
   * Generate the recommendations of a session and never fail the event.
   *
   * A session was stored and the training happened. A recommendation that
   * cannot be produced is a missing suggestion, not a failed upload, so the
   * error is swallowed and the upload succeeds.
   */
  generateQuietly(userId: string, sessionId: string): Promise<void>;
};

/**
 * The service of the workout sessions.
 *
 * The device measures the session and uploads the metrics. The server
 * validates them, derives the summary and stores them.
 *
 * The upload is idempotent on the identifier of the session: the same session
 * uploaded twice returns the same session instead of creating a second one,
 * so a retry on a flaky connection never double-counts the training.
 */
export class SessionService {
  private readonly repository: CoachRepository;
  private readonly now: () => Date;
  private readonly generateId: () => string;
  private readonly healthSnapshot: HealthSnapshotRecomputer | null;
  private readonly recommendation: CoachRecommendationGenerator | null;

  constructor(dependencies: SessionServiceDependencies) {
    this.repository = dependencies.repository;
    this.now = dependencies.now;
    this.generateId = dependencies.generateId;
    this.healthSnapshot = dependencies.healthSnapshot ?? null;
    this.recommendation = dependencies.recommendation ?? null;
  }

  /**
   * Store the session of the user.
   *
   * @returns The stored session, and whether it was already there.
   */
  async upload(
    userId: string,
    payload: WorkoutSessionUploadInput,
  ): Promise<{ session: WorkoutSession; created: boolean }> {
    const existing = await this.repository.findSessionById(
      userId,
      payload.sessionId,
    );

    if (existing) {
      return { session: await this.toSession(existing), created: false };
    }

    const now = this.now().toISOString();

    const row = await this.repository.createSession({
      id: this.generateId(),
      userId,
      sessionId: payload.sessionId,
      startedAt: payload.startedAt,
      completedAt: payload.completedAt,
      durationSeconds: payload.durationSeconds,
      perceivedExertion: payload.perceivedExertion ?? null,
      processingMode: payload.device.processingMode,
      devicePlatform: payload.device.platform,
      summary: this.summarize(payload.exercises, payload.durationSeconds),
      exercises: payload.exercises.map((exercise) => ({
        id: this.generateId(),
        exerciseId: exercise.exerciseId,
        sets: exercise.sets,
        targetReps: exercise.targetReps ?? null,
        detectedReps: exercise.detectedReps,
        validReps: exercise.validReps,
        averageRepDurationMs: exercise.averageRepDurationMs ?? null,
        minimumAngle: exercise.averageRangeOfMotion?.minimumAngle ?? null,
        maximumAngle: exercise.averageRangeOfMotion?.maximumAngle ?? null,
        formIssues: exercise.formIssues,
      })),
      now,
    });

    // The state of the user is recomputed right after the event: the target,
    // the balance and the recovery read the same numbers everywhere.
    await this.healthSnapshot?.recomputeQuietly(userId, "WORKOUT_COMPLETED");

    /**
     * The recommendations of the coach.
     *
     * They are produced right after the training, because they reason about
     * the state the session just changed. A recommendation that cannot be
     * produced never fails the upload: the training happened either way.
     */
    await this.recommendation?.generateQuietly(userId, payload.sessionId);

    return { session: await this.toSession(row), created: true };
  }

  /**
   * The session of the user.
   *
   * A session of another user is not found: the server never confirms that a
   * session exists when it does not belong to the caller.
   */
  async get(userId: string, sessionId: string): Promise<WorkoutSession> {
    const row = await this.repository.findSessionById(userId, sessionId);

    if (!row) {
      throw coachErrors.sessionNotFound();
    }

    return this.toSession(row);
  }

  /**
   * The sessions of the user.
   *
   * The exercises of every session are read in one query: reading them one
   * by one would issue one query per session, and a month of training would
   * then cost thirty round trips for what one carries.
   */
  async list(
    userId: string,
    from: string | null,
    to: string | null,
  ): Promise<WorkoutSession[]> {
    const rows = await this.repository.listSessions(userId, from, to);

    if (rows.length === 0) {
      return [];
    }

    const exercises = await this.repository.listExercisesForSessions(
      rows.map((row) => row.id),
    );
    const bySession = new Map<string, WorkoutExerciseRow[]>();

    for (const exercise of exercises) {
      const bucket = bySession.get(exercise.sessionId);
      bucket ? bucket.push(exercise) : bySession.set(exercise.sessionId, [exercise]);
    }

    return rows.map((row) => this.toSessionWithExercises(row, bySession.get(row.id) ?? []));
  }

  /**
   * The summary of a session.
   *
   * The summary is derived from the metrics of the exercises, so the client
   * never has to compute it.
   */
  private summarize(
    exercises: WorkoutSessionUploadInput["exercises"],
    durationSeconds: number,
  ): WorkoutSessionSummary {
    const totalReps = exercises.reduce(
      (total, exercise) => total + exercise.detectedReps,
      0,
    );
    const validReps = exercises.reduce(
      (total, exercise) => total + exercise.validReps,
      0,
    );

    return {
      totalReps,
      validReps,
      durationSeconds,
      completionRate:
        totalReps === 0 ? 0 : Math.round((validReps / totalReps) * 100) / 100,
      exerciseCount: exercises.length,
    };
  }

  /**
   * Map a stored session to the contract of the clients.
   */
  private async toSession(row: WorkoutSessionRow): Promise<WorkoutSession> {
    const exercises = await this.repository.listSessionExercises(row.id);

    return this.toSessionWithExercises(row, exercises);
  }

  /**
   * Map a stored session and its already-read exercises to the contract.
   */
  private toSessionWithExercises(
    row: WorkoutSessionRow,
    exercises: WorkoutExerciseRow[],
  ): WorkoutSession {
    return {
      id: row.id,
      userId: row.userId,
      sessionId: row.sessionId,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      durationSeconds: row.durationSeconds,
      perceivedExertion: row.perceivedExertion,
      processingMode: row.processingMode,
      devicePlatform: row.devicePlatform,
      exercises: exercises.map(toExerciseMetric),
      summary: row.summary,
      createdAt: row.createdAt,
    };
  }
}

/**
 * Map a stored exercise to the contract of the clients.
 */
function toExerciseMetric(row: WorkoutExerciseRow): ExerciseSessionMetric {
  return {
    exerciseId: row.exerciseId,
    sets: row.sets,
    targetReps: row.targetReps,
    detectedReps: row.detectedReps,
    validReps: row.validReps,
    averageRepDurationMs: row.averageRepDurationMs,
    averageRangeOfMotion: {
      minimumAngle: row.minimumAngle,
      maximumAngle: row.maximumAngle,
    },
    formIssues: row.formIssues,
  };
}
