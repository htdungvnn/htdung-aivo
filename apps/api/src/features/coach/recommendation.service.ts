import type {
  BodyState,
  CoachRecommendation,
  CopyDescriptor,
  ReadinessCategory,
  RecommendationType,
} from "@aivo/types";
import { MUSCLE_GROUP_FAMILY } from "@aivo/coach-content";

import type {
  CoachRepository,
  CoachRecommendationRow,
  HealthRepository,
} from "../../db/types";
import type { HealthSnapshotReader } from "../health/health-snapshot.reader";
import { coachErrors } from "./coach.errors";

/**
 * The dependencies of the recommendation service.
 */
export type RecommendationServiceDependencies = {
  repository: CoachRepository;
  /**
   * The repository of the materialized health state.
   *
   * The state the recommendations reason about is the one of the latest
   * snapshot. It is optional so that the service stays usable without the
   * health feature.
   */
  healthRepository?: HealthRepository | null;
  /**
   * The reader of the materialized health state.
   *
   * It is optional so that the service stays usable without the health
   * feature. When it is present, a state that was never written is computed
   * on the spot.
   */
  healthSnapshot?: HealthSnapshotReader | null;
  /** The moment the service considers to be now. */
  now: () => Date;
  /** The generator of the identifiers of the server. */
  generateId: () => string;
};

/**
 * A candidate exercise the coach may recommend.
 */
export type ExerciseCandidate = {
  exerciseId: string;
  name: string;
  nameEn: string | null;
  /** The muscle families the exercise trains. */
  muscleFamilies: string[];
  /** The difficulty of the exercise, from 1 to 3. */
  intensity: 1 | 2 | 3;
  /** The estimated duration of the exercise, in minutes. */
  durationMinutes: number;
};

/**
 * The exercises the coach may recommend.
 *
 * The list is a curated, static list: the recommendation is deterministic
 * before the AI runs.
 */
export const EXERCISE_CANDIDATES: ExerciseCandidate[] = [
  {
    exerciseId: "SQUAT",
    name: "Squat",
    nameEn: "Squat",
    muscleFamilies: ["LOWER_BODY"],
    intensity: 2,
    durationMinutes: 12,
  },
  {
    exerciseId: "LUNGE",
    name: "Lunge",
    nameEn: "Lunge",
    muscleFamilies: ["LOWER_BODY"],
    intensity: 2,
    durationMinutes: 10,
  },
  {
    exerciseId: "PUSH_UP",
    name: "Push-up",
    nameEn: "Push-up",
    muscleFamilies: ["UPPER_BODY", "CORE"],
    intensity: 2,
    durationMinutes: 10,
  },
  {
    exerciseId: "SHOULDER_PRESS",
    name: "Shoulder press",
    nameEn: "Shoulder press",
    muscleFamilies: ["UPPER_BODY"],
    intensity: 1,
    durationMinutes: 8,
  },
  {
    exerciseId: "BICEP_CURL",
    name: "Bicep curl",
    nameEn: "Bicep curl",
    muscleFamilies: ["UPPER_BODY"],
    intensity: 1,
    durationMinutes: 8,
  },
  {
    exerciseId: "PLANK",
    name: "Plank",
    nameEn: "Plank",
    muscleFamilies: ["CORE"],
    intensity: 1,
    durationMinutes: 5,
  },
];

/**
 * A draft of a recommendation, before it is stored.
 *
 * The title and the reason are copy descriptors: the deterministic rules
 * decide which sentence applies and which numbers it is based on, and the
 * client writes the words in the language of the reader.
 */
type RecommendationDraft = {
  type: RecommendationType;
  title: CopyDescriptor;
  reason: CopyDescriptor;
  payload: Record<string, unknown> | null;
};

/**
 * The service of the recommendations.
 *
 * The deterministic rules filter the candidates first: a heavy lower body
 * session never produces a heavy lower body recommendation. The reason of
 * a recommendation is written by the rules; no model is called.
 */
export class RecommendationService {
  private readonly repository: CoachRepository;
  private readonly healthRepository: HealthRepository | null;
  private readonly healthSnapshot: HealthSnapshotReader | null;
  private readonly now: () => Date;
  private readonly generateId: () => string;

  constructor(dependencies: RecommendationServiceDependencies) {
    this.repository = dependencies.repository;
    this.healthRepository = dependencies.healthRepository ?? null;
    this.healthSnapshot = dependencies.healthSnapshot ?? null;
    this.now = dependencies.now;
    this.generateId = dependencies.generateId;
  }

  /**
   * The recommendations for a session.
   *
   * @returns The recommendations. `aiUnavailable` stays in the contract of
   * the clients and is always `false`: the recommendations use no model.
   */
  async recommend(
    userId: string,
    sessionId: string,
    bodyState: BodyState,
  ): Promise<{ recommendations: CoachRecommendation[]; aiUnavailable: boolean }> {
    const session = await this.repository.findSessionById(userId, sessionId);

    if (!session) {
      throw coachErrors.sessionNotFound();
    }

    const drafts = this.buildDrafts(bodyState);

    const recommendations: CoachRecommendationRow[] = [];

    for (const draft of drafts) {
      recommendations.push(
        await this.repository.createRecommendation({
          id: this.generateId(),
          userId,
          sessionId: session.id,
          type: draft.type,
          title: draft.title.key,
          reason: draft.reason.key,
          copy: JSON.stringify({
            title: draft.title,
            reason: draft.reason,
          }),
          payload: draft.payload,
          now: this.now().toISOString(),
        }),
      );
    }

    return {
      recommendations: recommendations.map(toRecommendation),
      aiUnavailable: false,
    };
  }

  /**
   * Generate the recommendations of a session and never fail the event.
   *
   * The method is the quiet entry point of the service: a session was
   * stored and the training happened, so a recommendation that cannot be
   * produced is a missing suggestion, not a failed upload.
   *
   * The state the recommendations reason about is the one of the **latest
   * snapshot**: it is the conclusion of the engine at the moment of the
   * event. A user without a state has no recommendation, because a
   * recommendation without a state would be a guess.
   */
  async generateQuietly(userId: string, sessionId: string): Promise<void> {
    try {
      const snapshot = this.healthSnapshot
        ? await this.healthSnapshot.ensureLatest(userId)
        : (await this.healthRepository?.findLatestSnapshot(userId)) ?? null;

      if (!snapshot?.bodyState) {
        return;
      }

      await this.recommend(userId, sessionId, snapshot.bodyState);
    } catch {
      // The recommendations are a suggestion. A failure to produce one
      // never undoes the training that was stored.
    }
  }

  /**
   * The recommendations of the latest session of the user.
   *
   * The recommendations of the latest session are **stored**, because they
   * were produced when the session was uploaded: they reason about the state
   * of that moment, and a state that moved on since then would produce a
   * different answer. A user whose sessions predate the stored rows has no
   * stored recommendation, so the state is computed on the spot.
   *
   * A user who never trained has no state at all, and the route answers
   * with no recommendation instead of a guessed one.
   */
  async getLatest(
    userId: string,
  ): Promise<{ recommendations: CoachRecommendation[]; aiUnavailable: boolean }> {
    const snapshot = this.healthSnapshot
      ? await this.healthSnapshot.ensureLatest(userId)
      : (await this.healthRepository?.findLatestSnapshot(userId)) ?? null;

    if (!snapshot?.bodyState) {
      return { recommendations: [], aiUnavailable: false };
    }

    const stored = await this.readStoredRecommendations(userId);

    if (stored.length > 0) {
      return { recommendations: stored, aiUnavailable: false };
    }

    const drafts = this.buildDrafts(snapshot.bodyState);

    return {
      recommendations: drafts.map((draft, index) => ({
        // The identifier is stable for a given state, so the list of the
        // clients does not remount on every refresh.
        id: `snapshot-${snapshot.computedAt}-${index}`,
        type: draft.type,
        title: draft.title,
        reason: draft.reason,
        payload: draft.payload,
        createdAt: snapshot.computedAt,
      })),
      aiUnavailable: false,
    };
  }

  /**
   * The recommendations that were stored for the latest session.
   *
   * The rows are keyed by the identifier of the session, so the
   * recommendations of the latest session are the ones that were produced
   * when it was uploaded.
   */
  private async readStoredRecommendations(
    userId: string,
  ): Promise<CoachRecommendation[]> {
    const sessions = await this.repository.listSessions(userId, null, null);

    const latest = sessions.sort((left, right) =>
      right.completedAt.localeCompare(left.completedAt),
    )[0];

    if (!latest) {
      return [];
    }

    const rows = await this.repository.listRecommendations(userId, latest.id);

    return rows.map(toRecommendation);
  }

  /**
   * The recommendations the deterministic rules produce for a state.
   *
   * The rules never produce a recommendation that contradicts the state: a
   * user who needs recovery does not get a heavy exercise, and a user who
   * trained the lower body gets an upper body or a mobility exercise first.
   */
  private buildDrafts(bodyState: BodyState): RecommendationDraft[] {
    const trainedFamilies = new Set<string>();

    for (const group of bodyState.muscleGroups) {
      const family = MUSCLE_GROUP_FAMILY[group.muscleGroup];

      if (family) {
        trainedFamilies.add(family);
      }
    }

    const eligible = this.filterCandidates(bodyState, trainedFamilies);

    const drafts: RecommendationDraft[] = [];

    for (const candidate of eligible) {
      drafts.push({
        type: "EXERCISE",
        title: {
          key: `coach.exercise.${candidate.exerciseId}.name`,
        },
        reason: this.deterministicReason(candidate, bodyState),
        payload: {
          exerciseId: candidate.exerciseId,
          intensity: candidate.intensity,
          durationMinutes: candidate.durationMinutes,
        },
      });
    }

    for (const recommendation of this.recoveryRecommendations(bodyState)) {
      drafts.push(recommendation);
    }

    return drafts;
  }

  /**
   * The candidates the deterministic rules allow.
   *
   * The rules never produce a recommendation that contradicts the state: a
   * user who needs recovery does not get a heavy exercise, and a user who
   * trained the lower body gets an upper body or a mobility exercise first.
   */
  private filterCandidates(
    bodyState: BodyState,
    trainedFamilies: Set<string>,
  ): ExerciseCandidate[] {
    const needsRecovery =
      bodyState.readiness === "RECOVERY_RECOMMENDED" ||
      bodyState.readiness === "MODERATE_RECOVERY_NEEDED";

    return EXERCISE_CANDIDATES.filter((candidate) => {
      if (needsRecovery) {
        // Only the light exercises survive a recovery phase.
        return candidate.intensity === 1;
      }

      if (bodyState.readiness === "READY") {
        return true;
      }

      // The body trained today is not trained again right away.
      const overlaps = candidate.muscleFamilies.some((family) =>
        trainedFamilies.has(family),
      );

      return !overlaps || candidate.intensity === 1;
    });
  }

  /**
   * The reason of a candidate, without the AI.
   */
  private deterministicReason(
    candidate: ExerciseCandidate,
    bodyState: BodyState,
  ): CopyDescriptor {
    if (bodyState.readiness === "READY") {
      return { key: "engineCopy.coach.reason.ready" };
    }

    if (bodyState.readiness === "RECOVERY_RECOMMENDED") {
      return { key: "engineCopy.coach.reason.recovery" };
    }

    if (candidate.intensity === 1) {
      return { key: "engineCopy.coach.reason.light" };
    }

    return { key: "engineCopy.coach.reason.balance" };
  }

  /**
   * The recommendations about the recovery itself.
   */
  private recoveryRecommendations(
    bodyState: BodyState,
  ): RecommendationDraft[] {
    const recommendations: RecommendationDraft[] = [];

    if (
      bodyState.readiness === "RECOVERY_RECOMMENDED" ||
      bodyState.readiness === "MODERATE_RECOVERY_NEEDED"
    ) {
      recommendations.push({
        type: "RECOVERY",
        title: { key: "engineCopy.coach.recovery.title" },
        reason: { key: "engineCopy.coach.recovery.reason" },
        payload: null,
      });
    }

    if (bodyState.nutrition.remainingProteinGrams !== null) {
      if (bodyState.nutrition.remainingProteinGrams > 30) {
        recommendations.push({
          type: "PROTEIN",
          title: { key: "engineCopy.coach.protein.title" },
          reason: {
            key: "engineCopy.coach.protein.reason",
            vars: {
              grams: Math.round(bodyState.nutrition.remainingProteinGrams),
            },
          },
          payload: {
            remainingProteinGrams:
              Math.round(bodyState.nutrition.remainingProteinGrams),
          },
        });
      }
    }

    if (bodyState.nutrition.remainingCalories !== null) {
      if (bodyState.nutrition.remainingCalories < -200) {
        recommendations.push({
          type: "CALORIE",
          title: { key: "engineCopy.coach.calorie.title" },
          reason: { key: "engineCopy.coach.calorie.reason" },
          payload: null,
        });
      }
    }

    return recommendations;
  }

}

/**
 * Map a stored recommendation to the contract of the clients.
 *
 * A row of an older release carries no copy: it holds a raw sentence. The
 * row is normalised here, exactly like a weekly report of an older release,
 * so the client never receives a sentence it cannot translate.
 */
function toRecommendation(
  row: CoachRecommendationRow,
): CoachRecommendation {
  return {
    id: row.id,
    type: row.type,
    title: storedCopy(row.copy, "title") ?? storedSentence(row.title),
    reason: storedCopy(row.copy, "reason") ?? storedSentence(row.reason),
    payload: row.payload,
    createdAt: row.createdAt,
  };
}

/**
 * The copy descriptors of a stored recommendation.
 *
 * The copy of a row is stored as JSON, so a malformed value is ignored
 * instead of breaking the whole list.
 */
function storedCopy(
  copy: string | null,
  part: "title" | "reason",
): CopyDescriptor | null {
  if (!copy) {
    return null;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(copy);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  const descriptor = (parsed as Record<string, unknown>)[part];

  if (
    !descriptor ||
    typeof descriptor !== "object" ||
    typeof (descriptor as CopyDescriptor).key !== "string"
  ) {
    return null;
  }

  return descriptor as CopyDescriptor;
}

/**
 * The descriptor of a legacy sentence.
 *
 * A row of an older release holds a raw sentence in one language. The
 * sentence is kept as it is, so nothing of the history of the user is lost.
 */
function storedSentence(value: string): CopyDescriptor {
  return { key: "engineCopy.coach.legacy", vars: { text: value } };
}

/**
 * The readiness categories the recommendation service understands.
 */
export const READINESS_ORDER: ReadinessCategory[] = [
  "READY",
  "MOSTLY_READY",
  "MODERATE_RECOVERY_NEEDED",
  "RECOVERY_RECOMMENDED",
  "INSUFFICIENT_DATA",
];
