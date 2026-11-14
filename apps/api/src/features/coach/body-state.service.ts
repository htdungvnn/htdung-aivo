import type {
  BodyState,
  MuscleGroupLoad,
  ReadinessCategory,
} from "@aivo/types";
import {
  accumulateMuscleLoad,
  calculateMovementQuality,
  calculateSessionLoad,
  estimateRecovery,
  estimateExerciseLoad,
  measureConsistency,
  MUSCLE_GROUP_FAMILY,
} from "@aivo/coach-content";

import type {
  CoachRepository,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../../db/types";
import { coachErrors } from "./coach.errors";

/**
 * The dependencies of the body state service.
 */
export type BodyStateServiceDependencies = {
  repository: CoachRepository;
  /** The moment the service considers to be now. */
  now: () => Date;
  /** The generator of the identifiers of the server. */
  generateId: () => string;
};

/**
 * The context the body state is calculated from.
 *
 * The context comes from the other features of AIVO: the nutrition diary
 * knows how much of the daily target is missing, and the plan knows the goal
 * of the user.
 */
export type BodyStateContext = {
  /** The hours of sleep of the last night. */
  sleepHours: number | null;
  /** How sore the user reported to be, from 1 to 10. */
  soreness: number | null;
  /** How energetic the user reported to be, from 1 to 10. */
  energy: number | null;
  /** How many calories are still missing for the day. */
  caloriesRemaining: number | null;
  /** How much of the protein target is still missing, in grams. */
  proteinRemainingGrams: number | null;
  /** The hours since the last session of the same muscle family. */
  hoursSinceLastSession: number | null;
};

/**
 * The service of the body state.
 *
 * The state is calculated by the deterministic engine of
 * `@aivo/coach-content`. The AI never produces the numbers: it only explains
 * them afterwards.
 */
export class BodyStateService {
  private readonly repository: CoachRepository;
  private readonly now: () => Date;
  private readonly generateId: () => string;

  constructor(dependencies: BodyStateServiceDependencies) {
    this.repository = dependencies.repository;
    this.now = dependencies.now;
    this.generateId = dependencies.generateId;
  }

  /**
   * Calculate the body state after a session and store it.
   */
  async calculate(
    userId: string,
    sessionId: string,
    context: BodyStateContext,
  ): Promise<BodyState> {
    const session = await this.repository.findSessionById(userId, sessionId);

    if (!session) {
      throw coachErrors.sessionNotFound();
    }

    const exercises = await this.repository.listSessionExercises(session.id);

    const state = this.buildState(session, exercises, context);

    await this.repository.saveBodyState({
      id: this.generateId(),
      userId,
      sessionId: session.id,
      state,
      confidence: state.confidence,
      now: this.now().toISOString(),
    });

    return state;
  }

  /**
   * The latest body state of the user.
   */
  async getLatest(userId: string): Promise<BodyState | null> {
    const row = await this.repository.findLatestBodyState(userId);

    return row?.state ?? null;
  }

  /**
   * Build the body state of a session.
   *
   * Every number of the state comes from the deterministic engine, so the same
   * session always produces the same state.
   */
  private buildState(
    session: WorkoutSessionRow,
    exercises: WorkoutExerciseRow[],
    context: BodyStateContext,
  ): BodyState {
    const totalReps = exercises.reduce(
      (total, exercise) => total + exercise.detectedReps,
      0,
    );
    const validReps = exercises.reduce(
      (total, exercise) => total + exercise.validReps,
      0,
    );
    const formIssueCount = exercises.reduce(
      (total, exercise) =>
        total + exercise.formIssues.reduce((sum, issue) => sum + issue.count, 0),
      0,
    );

    const durationMinutes = session.durationSeconds / 60;
    const sessionLoad =
      session.perceivedExertion !== null
        ? calculateSessionLoad(durationMinutes, session.perceivedExertion)
        : exercises.reduce((total, exercise) => {
            return (
              total +
              estimateExerciseLoad(
                exercise.validReps,
                exercise.averageRepDurationMs,
              )
            );
          }, 0);

    const recovery = estimateRecovery({
      sessionLoad,
      hoursSinceLastSession: context.hoursSinceLastSession,
      soreness: context.soreness,
      energy: context.energy,
      sleepHours: context.sleepHours,
      proteinRemainingGrams: context.proteinRemainingGrams,
      caloriesRemaining: context.caloriesRemaining,
      nutritionOnTrack:
        context.caloriesRemaining === null
          ? null
          : context.caloriesRemaining >= -200,
    });

    const quality = calculateMovementQuality({
      validRepRatio: totalReps === 0 ? 0 : validReps / totalReps,
      romConsistency: measureConsistency(
        exercises
          .map((exercise) => exercise.minimumAngle)
          .filter((angle): angle is number => angle !== null),
      ),
      tempoConsistency: measureConsistency(
        exercises
          .map((exercise) => exercise.averageRepDurationMs)
          .filter((duration): duration is number => duration !== null),
      ),
      formIssueCount,
      totalReps,
    });

    const muscleGroups = this.distributeMuscleLoad(exercises, sessionLoad);

    return {
      calculatedAt: this.now().toISOString(),
      readinessScore: recovery.score,
      fatigueScore: Math.max(0, 100 - recovery.score),
      recoveryScore: recovery.score,
      movementQualityScore: quality,
      readiness: recovery.category,
      message: null,
      factors: recovery.factors,
      muscleGroups,
      nutrition: {
        remainingCalories: context.caloriesRemaining,
        remainingProteinGrams: context.proteinRemainingGrams,
      },
      confidence: recovery.confidence,
      missingInputs: recovery.missingInputs,
    };
  }

  /**
   * The load of every muscle group of a session.
   */
  private distributeMuscleLoad(
    exercises: WorkoutExerciseRow[],
    sessionLoad: number,
  ): MuscleGroupLoad[] {
    const distributed = accumulateMuscleLoad(
      exercises.map((exercise) => ({
        exerciseId: exercise.exerciseId,
        load:
          sessionLoad === 0
            ? estimateExerciseLoad(
                exercise.validReps,
                exercise.averageRepDurationMs,
              )
            : sessionLoad / Math.max(exercises.length, 1),
      })),
    );

    return Object.entries(distributed)
      .map(([muscleGroup, load]) => ({
        muscleGroup,
        load: Math.round(load),
        hoursSinceLastSession: null,
        readiness: Math.max(
          0,
          Math.min(100, Math.round(100 - load / 10)),
        ),
      }))
      .sort((left, right) => right.load - left.load);
  }
}

/**
 * The families of the muscle groups, exported so the recommendation service
 * can filter by family.
 */
export const MUSCLE_FAMILIES = MUSCLE_GROUP_FAMILY;

/**
 * The readiness categories the clients can present.
 */
export const READINESS_CATEGORIES: ReadinessCategory[] = [
  "READY",
  "MOSTLY_READY",
  "MODERATE_RECOVERY_NEEDED",
  "RECOVERY_RECOMMENDED",
  "INSUFFICIENT_DATA",
];
