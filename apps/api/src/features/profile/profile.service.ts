import type {
  OnboardingProfile,
  ProfilePreferencesResponse,
} from "@aivo/types";
import type { ProfilePreferencesInput } from "@aivo/validation";

import type { OnboardingRepository } from "../../db/types";
import { profileErrors } from "./profile.errors";

/**
 * The dependencies of the profile service.
 */
export type ProfileServiceDependencies = {
  repository: OnboardingRepository;
  /** The moment the service considers to be now. */
  now: () => Date;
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
  constructor(private readonly ctx: ProfileServiceDependencies) {}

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

    return {
      primaryGoal: merged.primaryGoal ?? null,
      targetWeightKg: merged.targetWeightKg ?? null,
      units: merged.units ?? "METRIC",
      onboardingCompleted: existing.status === "COMPLETED",
    };
  }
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
