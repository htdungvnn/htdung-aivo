import type {
  OnboardingProfile,
  ProfileBodyInput,
  ProfileBodyResponse,
  ProfilePreferencesResponse,
} from "@aivo/types";
import type { ProfilePreferencesInput } from "@aivo/validation";

import type { OnboardingProfileRow, OnboardingRepository } from "../../db/types";
import { PlanService } from "../onboarding/plan.service";
import { profileErrors } from "./profile.errors";

/**
 * The dependencies of the profile service.
 */
export type ProfileServiceDependencies = {
  repository: OnboardingRepository;
  /** The moment the service considers to be now. */
  now: () => Date;
  /** The formula of the plan. Defaults to the one of the onboarding. */
  planService?: PlanService;
};

/**
 * The service of the profile preferences.
 *
 * The profile owns the preferences that follow a user across their devices:
 * the goal they train for, the weight they aim for and the unit system they
 * think in. The service stores them in the same row as the onboarding
 * answers, so there is one source of truth for the profile of a user.
 *
 * The service never calculates a metric: the goal analytics live in the
 * analysis feature and in the deterministic engine.
 */
export class ProfileService {
  private readonly planService: PlanService;

  constructor(private readonly ctx: ProfileServiceDependencies) {
    this.planService = ctx.planService ?? new PlanService();
  }

  /**
   * The body of a user: the four inputs of the energy model and the target
   * they produce.
   *
   * @throws ProfileError when the user has no profile at all.
   */
  async getBody(userId: string): Promise<ProfileBodyResponse> {
    const profile = await this.ctx.repository.findProfile(userId);

    if (!profile) {
      throw profileErrors.notFound();
    }

    const plan = await this.ctx.repository.findInitialPlan(userId);

    return toBodyResponse(profile.data, plan?.data.nutrition ?? null, plan !== null);
  }

  /**
   * Store the body of a user and recompute the nutrition target.
   *
   * Only the nutrition part of the plan follows the body: the training and
   * the steps the user agreed on never change behind their back. A user
   * without a plan (the onboarding is not finished) only gets the answers
   * stored; the onboarding builds the plan.
   *
   * @throws ProfileError when the user has no profile at all.
   */
  async updateBody(
    userId: string,
    input: ProfileBodyInput,
  ): Promise<ProfileBodyResponse> {
    const existing = await this.ctx.repository.findProfile(userId);

    if (!existing) {
      throw profileErrors.notFound();
    }

    const merged: OnboardingProfile = {
      ...existing.data,
      age: input.age,
      physiologicalProfile: input.physiologicalProfile,
      heightCm: input.heightCm,
      weightKg: input.weightKg,
    };

    await this.ctx.repository.updateProfile({
      userId,
      data: merged,
      now: this.ctx.now().toISOString(),
    });

    const refreshed = await this.refreshNutrition(userId, merged);

    return toBodyResponse(merged, refreshed.nutrition, refreshed.hasPlan);
  }

  /**
   * Recompute the nutrition target of the plan from the profile.
   *
   * The goal and the body are both inputs of the formula, so a change of
   * either one moves the target. The rest of the plan stays as it is.
   */
  private async refreshNutrition(
    userId: string,
    profile: OnboardingProfile,
  ): Promise<{ nutrition: ProfileBodyResponse["nutrition"]; hasPlan: boolean }> {
    const plan = await this.ctx.repository.findInitialPlan(userId);

    if (!plan) {
      return { nutrition: null, hasPlan: false };
    }

    const nutrition = this.planService.nutrition(profile);
    const goal = profile.primaryGoal ?? plan.data.goal;

    const stored = await this.ctx.repository.updateInitialPlan({
      userId,
      data: { ...plan.data, goal, nutrition },
    });

    return { nutrition: stored?.data.nutrition ?? nutrition, hasPlan: true };
  }

  /**
   * The preferences of the profile of a user.
   *
   * @throws ProfileError when the user has no profile at all.
   */
  async getPreferences(userId: string): Promise<ProfilePreferencesResponse> {
    const profile = await this.ctx.repository.findProfile(userId);

    if (!profile) {
      throw profileErrors.notFound();
    }

    return {
      primaryGoal: profile.data.primaryGoal ?? null,
      targetWeightKg: profile.data.targetWeightKg ?? null,
      units: profile.data.units ?? "METRIC",
      onboardingCompleted: profile.status === "COMPLETED",
    };
  }

  /**
   * Store the preferences of the profile of a user.
   *
   * The update is a merge: a client only sends what the user changed, so a
   * client that never touches the target weight never erases it.
   *
   * @throws ProfileError when the user has no profile at all.
   */
  async updatePreferences(
    userId: string,
    input: ProfilePreferencesInput,
  ): Promise<ProfilePreferencesResponse> {
    const existing = await this.ctx.repository.findProfile(userId);

    if (!existing) {
      throw profileErrors.notFound();
    }

    const merged = mergePreferences(existing.data, input);

    await this.ctx.repository.updateProfile({
      userId,
      data: merged,
      now: this.ctx.now().toISOString(),
    });

    // The goal is an input of the calories and of the protein, so a new goal
    // moves the target exactly as a new body does.
    if (input.primaryGoal !== undefined) {
      await this.refreshNutrition(userId, merged);
    }

    return {
      primaryGoal: merged.primaryGoal ?? null,
      targetWeightKg: merged.targetWeightKg ?? null,
      units: merged.units ?? "METRIC",
      onboardingCompleted: existing.status === "COMPLETED",
    };
  }
}

/**
 * The body of a profile, as the clients read it.
 */
function toBodyResponse(
  profile: OnboardingProfileRow["data"],
  nutrition: ProfileBodyResponse["nutrition"],
  hasPlan: boolean,
): ProfileBodyResponse {
  return {
    age: profile.age ?? null,
    physiologicalProfile:
      profile.physiologicalProfile === "FEMALE" ||
      profile.physiologicalProfile === "MALE"
        ? profile.physiologicalProfile
        : null,
    heightCm: profile.heightCm ?? null,
    weightKg: profile.weightKg ?? null,
    units: profile.units ?? "METRIC",
    nutrition,
    hasPlan,
  };
}

/**
 * Merge the preferences into the stored profile.
 *
 * Only the fields the client actually sent are overwritten, so an answer that
 * was deliberately left out stays untouched.
 */
function mergePreferences(
  existing: OnboardingProfile,
  incoming: ProfilePreferencesInput,
): OnboardingProfile {
  const merged: OnboardingProfile = { ...existing };

  if (incoming.primaryGoal !== undefined) {
    merged.primaryGoal = incoming.primaryGoal;
  }

  if (incoming.targetWeightKg !== undefined) {
    merged.targetWeightKg = incoming.targetWeightKg;
  }

  if (incoming.units !== undefined) {
    merged.units = incoming.units;
  }

  return merged;
}
