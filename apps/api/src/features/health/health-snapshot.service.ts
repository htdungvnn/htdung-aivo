import type {
  BodyState,
  Goal,
  HealthSnapshot,
  HealthSnapshotNutritionTarget,
  HealthSnapshotTrigger,
  MuscleGroupLoad,
  OnboardingProfile,
} from "@aivo/types";
import {
  accumulateMuscleLoad,
  calculateMovementQuality,
  calculateSessionLoad,
  estimateExerciseLoad,
  estimateRecovery,
  measureConsistency,
  readinessCategory,
} from "@aivo/coach-content";
import {
  acwrPenaltyOf,
  bodyStateMessage,
  buildHealthSnapshot,
  calculateLoadAnalytics,
  recalibrateTarget,
  totalDailyEnergyExpenditure,
  weightChangePerWeek,
  type EnergyProfile,
  type LoadDayInput,
} from "@aivo/analytics";

import type {
  BodyRepository,
  BodyWeightMeasurementRow,
  CoachRepository,
  HealthRepository,
  MealRow,
  NutritionRepository,
  OnboardingRepository,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../../db/types";
import { generateToken } from "../auth/crypto";

/**
 * The number of days of history the snapshot reads.
 *
 * The window is bounded: the ACWR needs 28 days and the weight trend needs
 * 7 of them, so 28 days is enough for every number of the snapshot.
 */
export const SNAPSHOT_WINDOW_DAYS = 28;

/**
 * The nutrition of the local day, as the recovery reads it.
 */
type DayNutrition = {
  calories: number;
  proteinGrams: number;
};

/**
 * The dependencies of the health snapshot service.
 *
 * The service gathers the inputs from the repositories of the owning domains
 * and writes the conclusion. It never calculates a number itself: the
 * engine does that.
 */
export type HealthSnapshotServiceDependencies = {
  repository: HealthRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  bodyRepository: BodyRepository;
  /** The moment the service considers to be now. */
  now: () => Date;
  /**
   * The timezone of the user.
   *
   * The snapshot carries the local day of the user, so the report and the
   * weekly plan read the same day the user lives in.
   */
  timeZone: () => string;
};

/**
 * The materialized health state of a user.
 *
 * The service recomputes the whole state after every event that changes the
 * body or the diet, and writes it. Every reader of the product then reads the
 * same row, so two screens can never disagree about a number.
 *
 * **The write never fails the event.** A meal is logged even when the
 * snapshot cannot be computed: the error is swallowed, the event succeeds,
 * and the next event tries again. A missing snapshot must never cost the
 * user a meal.
 */
export class HealthSnapshotService {
  private readonly repository: HealthRepository;
  private readonly onboardingRepository: OnboardingRepository;
  private readonly nutritionRepository: NutritionRepository;
  private readonly coachRepository: CoachRepository;
  private readonly bodyRepository: BodyRepository;
  private readonly now: () => Date;
  private readonly timeZone: () => string;

  constructor(dependencies: HealthSnapshotServiceDependencies) {
    this.repository = dependencies.repository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.coachRepository = dependencies.coachRepository;
    this.bodyRepository = dependencies.bodyRepository;
    this.now = dependencies.now;
    this.timeZone = dependencies.timeZone;
  }

  /**
   * The latest snapshot of a user.
   *
   * @returns The snapshot, or `null` when the user has none.
   */
  async getLatest(userId: string): Promise<HealthSnapshot | null> {
    const row = await this.repository.findLatestSnapshot(userId);

    if (!row) {
      return null;
    }

    return {
      computedAt: row.computedAt,
      nutritionTarget: row.nutritionTarget,
      bodyState: row.bodyState,
      recovery: row.recovery,
      load: row.load,
      dailySteps: row.dailySteps,
      missingInputs: row.missingInputs,
    };
  }

  /**
   * The state that is in force for a user.
   *
   * A user whose state was never written gets it computed on the spot. The
   * snapshot may predate the sessions of the user — a user who trained before
   * the migration that introduced the snapshot has rows that no event ever
   * rewrote — and a screen that reads an empty state would tell a user who
   * trained for weeks that they never did.
   *
   * The repair only runs when the state is **older than the last session** of
   * the user. A user who never trained has nothing to repair, so the read
   * never writes a row for them, and a user whose state is already current
   * never pays for a recomputation.
   *
   * The read never fails: a state that cannot be computed answers `null` and
   * the screen falls back to its own empty state.
   */
  async ensureLatest(userId: string): Promise<HealthSnapshot | null> {
    const latest = await this.getLatest(userId);

    const sessions = await this.coachRepository.listSessions(
      userId,
      null,
      null,
    );

    const lastSession = sessions[0];

    // The user never trained: there is no state to compute.
    if (!lastSession) {
      return latest;
    }

    // The state is at least as recent as the last session: it is current.
    if (
      latest &&
      new Date(latest.computedAt).getTime() >=
        new Date(lastSession.completedAt).getTime()
    ) {
      return latest;
    }

    // The state is older than the last session of the user: it is computed
    // again, so the screen shows what the user actually did.
    return this.recomputeQuietlyAndRead(userId);
  }

  /**
   * Recompute the state of a user and read it back.
   *
   * A failure of the computation answers `null` instead of breaking the read:
   * a screen that shows no state is better than a screen that shows an error.
   */
  private async recomputeQuietlyAndRead(
    userId: string,
  ): Promise<HealthSnapshot | null> {
    try {
      return await this.recompute(userId, "WORKOUT_COMPLETED");
    } catch {
      return null;
    }
  }

  /**
   * Recompute the health state of a user and write it.
   *
   * @param trigger The event that caused the recomputation.
   * @returns The snapshot, or `null` when the state could not be computed.
   */
  async recompute(
    userId: string,
    trigger: HealthSnapshotTrigger,
  ): Promise<HealthSnapshot | null> {
    const now = this.now();
    const timeZone = this.timeZone();
    const date = this.localDate(now, timeZone);
    const windowStart = this.addDays(date, -SNAPSHOT_WINDOW_DAYS);

    const [plan, profile, sessions, measurements, meals] = await Promise.all([
      this.onboardingRepository.findInitialPlan(userId),
      this.onboardingRepository.findProfile(userId),
      this.coachRepository.listSessions(userId, windowStart, null),
      this.bodyRepository.listMeasurements(userId, windowStart, null, null),
      this.nutritionRepository.listMealsBetween(
        userId,
        windowStart,
        now.toISOString(),
      ),
    ]);

    const baseline = plan?.data.nutrition
      ? {
          calories: plan.data.nutrition.dailyCalories,
          proteinGrams: plan.data.nutrition.proteinGrams,
          fatGrams: plan.data.nutrition.fatGrams,
          carbohydrateGrams: plan.data.nutrition.carbohydrateGrams,
        }
      : null;

    const nutritionTarget = this.recalibrate(
      baseline,
      profile?.data ?? null,
      measurements,
      plan?.data.goal ?? "MAINTAIN_HEALTH",
    );

    const consumed = this.consumedOn(meals, date, timeZone);

    const bodyState = await this.buildBodyState(sessions, nutritionTarget, consumed);

    const loadDays = this.buildLoadDays(sessions, date, timeZone);

    // The workload ratio of the week is a factor of the readiness: a user
    // whose acute load is far above their chronic one is not ready, even
    // when the session of yesterday was light.
    const load = calculateLoadAnalytics(loadDays, date);
    const acwrPenalty = acwrPenaltyOf(load?.acwr ?? null);

    const missingInputs: string[] = [];

    if (!nutritionTarget) {
      missingInputs.push("nutrition_target");
    }

    if (!bodyState) {
      missingInputs.push("body_state");
    }

    if (measurements.length === 0) {
      missingInputs.push("weight");
    }

    const snapshot = buildHealthSnapshot({
      computedAt: now.toISOString(),
      date,
      nutritionTarget,
      bodyState: this.withWorkloadPenalty(bodyState, acwrPenalty),
      loadDays,
      dailySteps: plan?.data.movement.dailySteps ?? null,
      missingInputs,
    });

    await this.repository.saveSnapshot({
      id: generateToken(16),
      userId,
      date,
      timezone: timeZone,
      nutritionTarget: snapshot.nutritionTarget,
      bodyState: snapshot.bodyState,
      recovery: snapshot.recovery,
      load: snapshot.load,
      dailySteps: snapshot.dailySteps,
      missingInputs: snapshot.missingInputs,
      computedAt: snapshot.computedAt,
    });

    return snapshot;
  }

  /**
   * The nutrition target that is in force, recalibrated from the weight trend.
   *
   * The baseline is the target the onboarding wrote. The recalibration moves
   * it by five percent when the body has really moved away from the plan, so
   * the target follows the user instead of staying at the number the
   * onboarding wrote.
   *
   * The plan is never rewritten by the recalibration: the plan is the
   * baseline, and the snapshot carries the current target.
   */
  private recalibrate(
    baseline: HealthSnapshotNutritionTarget | null,
    profile: OnboardingProfile | null,
    measurements: BodyWeightMeasurementRow[],
    goal: Goal,
  ): HealthSnapshotNutritionTarget | null {
    if (!baseline) {
      return null;
    }

    const energyProfile = this.energyProfile(profile, measurements);

    const maintenance = totalDailyEnergyExpenditure(energyProfile);

    if (maintenance === null) {
      return baseline;
    }

    const change = weightChangePerWeek(
      measurements.map((measurement) => ({
        date: this.localDateOf(measurement.measuredAt, this.timeZone()),
        weightKg: measurement.weightKg,
      })),
    );

    const recalibrated = recalibrateTarget({
      targetCalories: baseline.calories,
      tdeeCalories: maintenance,
      weightChangePerWeekKg: change,
      weightKg: energyProfile.weightKg ?? 0,
      goal,
      calorieFloor: this.calorieFloor(profile),
    });

    if (!recalibrated) {
      return baseline;
    }

    return {
      calories: recalibrated.calories,
      proteinGrams: recalibrated.proteinGrams,
      fatGrams: recalibrated.fatGrams,
      carbohydrateGrams: recalibrated.carbohydrateGrams,
    };
  }

  /**
   * The physiological inputs of the energy model of a user.
   *
   * The weight comes from the **last measurement** of the user when there is
   * one: the measurement is what the body did, while the profile carries the
   * weight the user typed.
   */
  private energyProfile(
    profile: OnboardingProfile | null,
    measurements: BodyWeightMeasurementRow[],
  ): EnergyProfile {
    const latest = measurements[measurements.length - 1];

    return {
      weightKg: latest?.weightKg ?? profile?.weightKg ?? null,
      heightCm: profile?.heightCm ?? null,
      age: profile?.age ?? null,
      physiologicalProfile:
        profile?.physiologicalProfile === "FEMALE" ||
        profile?.physiologicalProfile === "MALE"
          ? profile.physiologicalProfile
          : null,
      activityLevel: profile?.activityLevel ?? null,
    };
  }

  /**
   * The lowest number of calories the target may carry.
   *
   * The floor is the conservative one of the safety policy: it applies to
   * everybody, and the policy of the sex raises it when it lands.
   */
  private calorieFloor(profile: OnboardingProfile | null): number {
    return profile?.physiologicalProfile === "MALE" ? 1500 : 1200;
  }

  /**
   * Recompute the state and never fail the event.
   *
   * The caller is an event: a meal, a session or a measurement. A failure of
   * the snapshot is a failure of the summary, not of the event, so it is
   * swallowed here and the event succeeds.
   */
  async recomputeQuietly(
    userId: string,
    trigger: HealthSnapshotTrigger,
  ): Promise<void> {
    try {
      await this.recompute(userId, trigger);
    } catch {
      // The snapshot could not be computed. The event is already written, the
      // next event tries again and the readers fall back to their baseline.
    }
  }

  /**
   * The state of the body, from the last session.
   *
   * The state is calculated by the deterministic engine of
   * `@aivo/coach-content`, so it never depends on a model. The inputs the
   * user did not give — the soreness, the energy, the sleep — stay missing,
   * so the state never pretends to be more precise than it is.
   */
  private async buildBodyState(
    sessions: WorkoutSessionRow[],
    target: HealthSnapshotNutritionTarget | null,
    consumed: DayNutrition,
  ): Promise<BodyState | null> {
    if (sessions.length === 0) {
      return null;
    }

    // The repository returns the sessions from the newest to the oldest, so
    // the **first** one is the latest session. Reading the last element would
    // describe the oldest session of the window instead of the latest one.
    const session = sessions[0]!;

    const exercises = await this.coachRepository.listSessionExercises(
      session.id,
    );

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
        total +
        exercise.formIssues.reduce((sum, issue) => sum + issue.count, 0),
      0,
    );

    const durationMinutes = session.durationSeconds / 60;

    const sessionLoad =
      session.perceivedExertion !== null
        ? calculateSessionLoad(durationMinutes, session.perceivedExertion)
        : exercises.reduce(
            (total, exercise) =>
              total +
              estimateExerciseLoad(
                exercise.validReps,
                exercise.averageRepDurationMs,
              ),
            0,
          );

    const caloriesRemaining = target
      ? target.calories - consumed.calories
      : null;

    const proteinRemainingGrams = target
      ? target.proteinGrams - consumed.proteinGrams
      : null;

    const recovery = estimateRecovery({
      sessionLoad,
      hoursSinceLastSession: this.hoursSinceLastSession(sessions),
      soreness: null,
      energy: null,
      sleepHours: null,
      proteinRemainingGrams,
      caloriesRemaining,
      nutritionOnTrack:
        caloriesRemaining === null ? null : caloriesRemaining >= -200,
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

    return {
      calculatedAt: this.now().toISOString(),
      readinessScore: recovery.score,
      fatigueScore: Math.max(0, 100 - recovery.score),
      recoveryScore: recovery.score,
      movementQualityScore: quality,
      readiness: recovery.category,
      message: bodyStateMessage(recovery.category),
      factors: recovery.factors,
      muscleGroups: this.distributeMuscleLoad(
        exercises,
        sessionLoad,
        this.hoursSinceLastSession(sessions),
      ),
      nutrition: {
        remainingCalories: caloriesRemaining,
        remainingProteinGrams: proteinRemainingGrams,
      },
      confidence: recovery.confidence,
      missingInputs: recovery.missingInputs,
    };
  }

  /**
   * The state of the body, with the penalty of the workload ratio.
   *
   * The ratio is a heuristic with a wide error band, so it only lowers the
   * readiness: it never raises it, and it never turns a state into a
   * confident one.
   */
  private withWorkloadPenalty(
    bodyState: BodyState | null,
    penalty: number,
  ): BodyState | null {
    if (!bodyState || penalty <= 0) {
      return bodyState;
    }

    const readinessScore = Math.max(
      0,
      Math.min(100, (bodyState.readinessScore ?? 0) - penalty),
    );

    return {
      ...bodyState,
      readinessScore,
      recoveryScore: readinessScore,
      fatigueScore: Math.max(0, 100 - readinessScore),
      readiness: readinessCategory(readinessScore),
      factors: [...bodyState.factors, "workload_spike"],
    };
  }

  /**
   * The hours since the last session of the user.
   *
   * The recovery estimate needs to know whether the user trained recently, so
   * the input is measured from the session that actually happened. Without it
   * the estimate would always report the input as missing and would never
   * lower the readiness of a user who trained a few hours ago.
   */
  private hoursSinceLastSession(sessions: WorkoutSessionRow[]): number | null {
    // The repository returns the sessions from the newest to the oldest.
    const last = sessions[0];

    if (!last) {
      return null;
    }

    const hours =
      (this.now().getTime() - new Date(last.completedAt).getTime()) / 3_600_000;

    return Number.isFinite(hours) && hours >= 0 ? hours : null;
  }

  /**
   * The load of every muscle group of a session.
   */
  private distributeMuscleLoad(
    exercises: WorkoutExerciseRow[],
    sessionLoad: number,
    hoursSinceLastSession: number | null,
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
        // The muscle groups of the session were trained in that session, so
        // the hours since they were trained are the hours since it.
        hoursSinceLastSession,
        readiness: Math.max(0, Math.min(100, Math.round(100 - load / 10))),
      }))
      .sort((left, right) => right.load - left.load);
  }

  /**
   * The load of every day of the window.
   */
  private buildLoadDays(
    sessions: WorkoutSessionRow[],
    date: string,
    timeZone: string,
  ): LoadDayInput[] {
    const byDay = new Map<string, number>();

    for (const session of sessions) {
      const day = this.localDateOf(session.completedAt, timeZone);

      if (day > date) {
        continue;
      }

      byDay.set(day, (byDay.get(day) ?? 0) + this.sessionLoad(session));
    }

    return [...byDay.entries()]
      .map(([day, load]) => ({ date: day, load }))
      .sort((left, right) => left.date.localeCompare(right.date));
  }

  /**
   * The load of a session.
   *
   * The load comes from the perceived exertion when the user gave one, and
   * from the duration otherwise.
   */
  private sessionLoad(session: WorkoutSessionRow): number {
    const durationMinutes = session.durationSeconds / 60;

    if (session.perceivedExertion !== null) {
      return calculateSessionLoad(durationMinutes, session.perceivedExertion);
    }

    return durationMinutes * 5;
  }

  /**
   * The nutrition the user consumed on a local day.
   */
  private consumedOn(
    meals: MealRow[],
    date: string,
    timeZone: string,
  ): DayNutrition {
    return meals
      .filter((meal) => this.localDateOf(meal.consumedAt, timeZone) === date)
      .reduce(
        (total, meal) => ({
          calories: total.calories + meal.nutrition.calories,
          proteinGrams: total.proteinGrams + meal.nutrition.protein,
        }),
        { calories: 0, proteinGrams: 0 },
      );
  }

  /**
   * The local day of a moment, in the timezone of the user.
   */
  private localDate(moment: Date, timeZone: string): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(moment);
  }

  /**
   * The local day of an ISO timestamp, in the timezone of the user.
   */
  private localDateOf(isoTimestamp: string, timeZone: string): string {
    return this.localDate(new Date(isoTimestamp), timeZone);
  }

  /**
   * Add a number of days to a local day.
   */
  private addDays(date: string, days: number): string {
    const [year, month, day] = date.split("-").map(Number);

    const moment = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));

    moment.setUTCDate(moment.getUTCDate() + days);

    return moment.toISOString().slice(0, 10);
  }
}
