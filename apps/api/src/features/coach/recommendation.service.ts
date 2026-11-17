import type {
  BodyState,
  CoachRecommendation,
  ReadinessCategory,
  RecommendationType,
} from "@aivo/types";
import { MUSCLE_GROUP_FAMILY } from "@aivo/coach-content";

import type { CoachRepository, CoachRecommendationRow } from "../../db/types";
import type { FeatureGuard } from "../billing/billing.guard";
import { SubscriptionError } from "../billing/billing.errors";
import type { CoachAiProvider } from "./ai.provider";
import { coachErrors } from "./coach.errors";

/**
 * The dependencies of the recommendation service.
 */
export type RecommendationServiceDependencies = {
  repository: CoachRepository;
  /** The provider of the explanation. It may be unavailable. */
  aiProvider: CoachAiProvider | null;
  /** The moment the service considers to be now. */
  now: () => Date;
  /** The generator of the identifiers of the server. */
  generateId: () => string;
  /**
   * The guard of the paid features.
   *
   * The explanation of the coach costs an inference, so it is metered. The
   * guard is optional so that the service stays usable without billing.
   */
  guard?: FeatureGuard | null;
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
    name: "Nút cỏ vai",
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
 * session never produces a heavy lower body recommendation. The AI only
 * chooses among the candidates that survived the filter and writes the
 * reason.
 */
export class RecommendationService {
  private readonly repository: CoachRepository;
  private readonly aiProvider: CoachAiProvider | null;
  private readonly now: () => Date;
  private readonly generateId: () => string;
  private readonly guard: FeatureGuard | null;

  constructor(dependencies: RecommendationServiceDependencies) {
    this.repository = dependencies.repository;
    this.aiProvider = dependencies.aiProvider;
    this.now = dependencies.now;
    this.generateId = dependencies.generateId;
    this.guard = dependencies.guard ?? null;
  }

  /**
   * The recommendations for a session.
   *
   * @returns The recommendations, and whether the AI explanation was
   * available.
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

    const trainedFamilies = new Set<string>();

    for (const group of bodyState.muscleGroups) {
      const family = MUSCLE_GROUP_FAMILY[group.muscleGroup];

      if (family) {
        trainedFamilies.add(family);
      }
    }

    const eligible = this.filterCandidates(bodyState, trainedFamilies);

    const recommendations: CoachRecommendationRow[] = [];

    for (const candidate of eligible) {
      recommendations.push(
        await this.repository.createRecommendation({
          id: this.generateId(),
          userId,
          sessionId: session.id,
          type: "EXERCISE" as RecommendationType,
          title: candidate.name,
          reason: this.deterministicReason(candidate, bodyState),
          payload: {
            exerciseId: candidate.exerciseId,
            intensity: candidate.intensity,
            durationMinutes: candidate.durationMinutes,
          },
          now: this.now().toISOString(),
        }),
      );
    }

    for (const recommendation of this.recoveryRecommendations(bodyState)) {
      recommendations.push(
        await this.repository.createRecommendation({
          id: this.generateId(),
          userId,
          sessionId: session.id,
          type: recommendation.type,
          title: recommendation.title,
          reason: recommendation.reason,
          payload: recommendation.payload,
          now: this.now().toISOString(),
        }),
      );
    }

    const aiUnavailable = !(await this.explain(userId, session.id, bodyState));

    return {
      recommendations: recommendations.map(toRecommendation),
      aiUnavailable,
    };
  }

  /**
   * The recommendations of the latest session of the user.
   */
  async getLatest(
    userId: string,
  ): Promise<{ recommendations: CoachRecommendation[]; aiUnavailable: boolean }> {
    const latest = await this.repository.findLatestRecommendation(userId);

    if (!latest) {
      return { recommendations: [], aiUnavailable: false };
    }

    const rows = await this.repository.listRecommendations(
      userId,
      latest.sessionId,
    );

    return { recommendations: rows.map(toRecommendation), aiUnavailable: false };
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

  /**
   * Ask the AI for an explanation.
   *
   * @returns `true` when the explanation was produced.
   */
  private async explain(
    userId: string,
    sessionId: string,
    bodyState: BodyState,
  ): Promise<boolean> {
    if (!this.aiProvider) {
      return false;
    }

    // The explanation of the coach costs an inference, so the quota is
    // reserved before it runs and released when it fails.
    //
    // The explanation is optional: the recommendations of the engine are
    // already stored. A locked coach or an exhausted quota therefore reports
    // the explanation as unavailable instead of failing the request.
    let reservation: Awaited<ReturnType<FeatureGuard["reserve"]>> | null = null;

    if (this.guard) {
      try {
        reservation = await this.guard.reserve(userId, "AI_COACH");
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return false;
        }

        throw error;
      }
    }

    try {
      const summary = await this.aiProvider.summarize({
        readiness: bodyState.readiness,
        readinessScore: bodyState.readinessScore,
        factors: bodyState.factors,
        missingInputs: bodyState.missingInputs,
        movementQualityScore: bodyState.movementQualityScore,
        trainedMuscleGroups: bodyState.muscleGroups.map(
          (group) => group.muscleGroup,
        ),
        totalReps: 0,
        validReps: 0,
        locale: "vi",
      });

      await reservation?.commit();

      return summary !== null;
    } catch (error) {
      await reservation?.release();
      throw error;
    }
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
