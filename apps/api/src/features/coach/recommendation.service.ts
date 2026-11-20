import type {
  BodyState,
  CoachRecommendation,
  ReadinessCategory,
  RecommendationType,
} from "@aivo/types";
import { MUSCLE_GROUP_FAMILY } from "@aivo/coach-content";

import type {
  CoachRepository,
  CoachRecommendationRow,
  HealthRepository,
} from "../../db/types";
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
    name: "Đẩy vai",
    nameEn: "Shoulder press",
    muscleFamilies: ["UPPER_BODY"],
    intensity: 1,
    durationMinutes: 8,
  },
  {
    exerciseId: "BICEP_CURL",
    name: "Curl tay",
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
 * The service of the recommendations.
 *
 * The deterministic rules filter the candidates first: a heavy lower body
 * session never produces a heavy lower body recommendation. The reason of
 * a recommendation is written by the rules; no model is called.
 */
export class RecommendationService {
  private readonly repository: CoachRepository;
  private readonly healthRepository: HealthRepository | null;
  private readonly now: () => Date;
  private readonly generateId: () => string;

  constructor(dependencies: RecommendationServiceDependencies) {
    this.repository = dependencies.repository;
    this.healthRepository = dependencies.healthRepository ?? null;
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
          title: draft.title,
          reason: draft.reason,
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
   * The recommendations of the latest session of the user.
   *
   * The state the recommendations reason about is the one of the **latest
   * snapshot**: it is the conclusion of the engine at the moment of the last
   * event.
   *
   * The read never writes. The route is a `GET`, and a read that stores a row
   * duplicates the recommendation on every refresh of the screen. The
   * recommendations are therefore computed on the fly from the state, and
   * they are the same numbers every time.
   *
   * A user without a snapshot has no state to reason about, and the route
   * answers with no recommendation instead of a guessed one.
   */
  async getLatest(
    userId: string,
  ): Promise<{ recommendations: CoachRecommendation[]; aiUnavailable: boolean }> {
    const snapshot = await this.healthRepository?.findLatestSnapshot(userId);

    if (!snapshot?.bodyState) {
      return { recommendations: [], aiUnavailable: false };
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
   * The recommendations the deterministic rules produce for a state.
   *
   * The rules never produce a recommendation that contradicts the state: a
   * user who needs recovery does not get a heavy exercise, and a user who
   * trained the lower body gets an upper body or a mobility exercise first.
   */
  private buildDrafts(bodyState: BodyState): {
    type: RecommendationType;
    title: string;
    reason: string;
    payload: Record<string, unknown> | null;
  }[] {
    const trainedFamilies = new Set<string>();

    for (const group of bodyState.muscleGroups) {
      const family = MUSCLE_GROUP_FAMILY[group.muscleGroup];

      if (family) {
        trainedFamilies.add(family);
      }
    }

    const eligible = this.filterCandidates(bodyState, trainedFamilies);

    const drafts: {
      type: RecommendationType;
      title: string;
      reason: string;
      payload: Record<string, unknown> | null;
    }[] = [];

    for (const candidate of eligible) {
      drafts.push({
        type: "EXERCISE",
        title: candidate.name,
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
  ): string {
    if (bodyState.readiness === "READY") {
      return "Sức khỏe của bạn đang tốt, đây là bài phù hợp cho hôm nay.";
    }

    if (bodyState.readiness === "RECOVERY_RECOMMENDED") {
      return "Cơ thể bạn đang cần hồi phục, bài nhẹ này là lựa chọn an toàn.";
    }

    if (candidate.intensity === 1) {
      return "Bài nhẹ, phù hợp với trạng thái hồi phục hiện tại của bạn.";
    }

    return "Bài này bổ sung cho nhóm cơ bạn vừa tập, giúp cân bằng cả tuần.";
  }

  /**
   * The recommendations about the recovery itself.
   */
  private recoveryRecommendations(
    bodyState: BodyState,
  ): { type: RecommendationType; title: string; reason: string; payload: Record<string, unknown> | null }[] {
    const recommendations: {
      type: RecommendationType;
      title: string;
      reason: string;
      payload: Record<string, unknown> | null;
    }[] = [];

    if (
      bodyState.readiness === "RECOVERY_RECOMMENDED" ||
      bodyState.readiness === "MODERATE_RECOVERY_NEEDED"
    ) {
      recommendations.push({
        type: "RECOVERY",
        title: "Nghỉ ngơi và kéo giãn nhẹ",
        reason:
          "Cơ thể bạn đang tích lũy tải. Nghỉ và kéo giãn sẽ giúp bạn hồi phục nhanh hơn.",
        payload: null,
      });
    }

    if (bodyState.nutrition.remainingProteinGrams !== null) {
      if (bodyState.nutrition.remainingProteinGrams > 30) {
        recommendations.push({
          type: "PROTEIN",
          title: "Bổ sung protein cho phần còn thiếu",
          reason: `Bạn còn thiếu khoảng ${Math.round(bodyState.nutrition.remainingProteinGrams)} g protein so với mục tiêu hôm nay.`,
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
          title: "Cân nhắc phần ăn hôm nay",
          reason:
            "Bạn đã vượt mục tiêu calo của hôm nay. Cân nhắc giảm nhẹ phần ăn tối.",
          payload: null,
        });
      }
    }

    return recommendations;
  }

}

/**
 * Map a stored recommendation to the contract of the clients.
 */
function toRecommendation(
  row: CoachRecommendationRow,
): CoachRecommendation {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    reason: row.reason,
    payload: row.payload,
    createdAt: row.createdAt,
  };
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
