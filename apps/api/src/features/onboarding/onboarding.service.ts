import type {
  OnboardingDraftRequest,
  OnboardingProfile,
  OnboardingStateResponse,
  OnboardingStatus,
  OnboardingStep,
  PlanSummary,
} from "@aivo/types";
import { missingRequiredFields, ONBOARDING_STEPS } from "@aivo/validation";

import type { OnboardingRepository } from "../../db/types";
import { generateToken } from "../auth/crypto";
import type { HealthSnapshotRecomputer } from "../health/health-snapshot.recomputer";
import { onboardingErrors } from "./onboarding.errors";
import { PlanService } from "./plan.service";

/** The context required to run the onboarding service. */
export type OnboardingServiceContext = {
  repository: OnboardingRepository;
  planService: PlanService;
  now: () => Date;
  /**
   * The start of the trial of AIVO Pro.
   *
   * The onboarding owns the moment the trial starts, but it never decides
   * what a trial is: the billing domain does. The dependency is therefore a
   * narrow callback instead of a direct dependency on the billing service.
   */
  startTrial?: (userId: string) => Promise<void>;
  /**
   * The recomputer of the materialized health state.
   *
   * The onboarding writes the plan of the user, so the state of the user is
   * materialized at that moment. The dependency is optional, so the
   * onboarding stays usable without the health feature.
   */
  healthSnapshot?: HealthSnapshotRecomputer | null;
};

/**
 * The onboarding domain.
 *
 * The server owns the onboarding state: the client can only read it, save a
 * draft and ask for the onboarding to be completed. The completion is
 * idempotent, so a retried request never produces a second plan.
 */
export class OnboardingService {
  constructor(private readonly ctx: OnboardingServiceContext) {}

  /**
   * Read the onboarding state of a user.
   */
  async getState(userId: string): Promise<OnboardingStateResponse> {
    const profile = await this.ctx.repository.findProfile(userId);
    if (!profile) {
      return {
        status: "NOT_STARTED",
        currentStep: "WELCOME",
        profile: {},
        dismissed: false,
        completedAt: null,
      };
    }

    return {
      status: profile.status,
      currentStep: resumeStep(
        profile.data,
        profile.currentStep as OnboardingStep,
      ),
      profile: profile.data,
      dismissed: profile.dismissed,
      completedAt: profile.completedAt,
    };
  }

  /**
   * Save a draft of the onboarding answers.
   *
   * The draft is merged into the stored profile so that a client that only
   * sends the answers of the current step does not erase the earlier ones.
   */
  async saveDraft(
    userId: string,
    draft: OnboardingDraftRequest,
    options: { dismissed?: boolean } = {},
  ): Promise<OnboardingStateResponse> {
    const existing = await this.ctx.repository.findProfile(userId);
    if (existing?.status === "COMPLETED") {
      throw onboardingErrors.alreadyCompleted();
    }

    const merged = mergeProfile(existing?.data ?? {}, draft.profile);
    const currentStep = draft.currentStep ?? existing?.currentStep ?? "WELCOME";
    const dismissed = options.dismissed ?? existing?.dismissed ?? false;

    const saved = await this.ctx.repository.saveProfile({
      userId,
      status: "IN_PROGRESS",
      currentStep,
      data: merged,
      dismissed,
      now: this.ctx.now().toISOString(),
    });

    return {
      status: saved.status,
      currentStep: saved.currentStep as OnboardingStep,
      profile: saved.data,
      dismissed: saved.dismissed,
      completedAt: saved.completedAt,
    };
  }

  /**
   * Let the user continue the onboarding later.
   *
   * The answers stay saved; only the entry point changes.
   */
  async dismiss(userId: string): Promise<OnboardingStateResponse> {
    const existing = await this.ctx.repository.findProfile(userId);
    if (!existing) {
      return this.getState(userId);
    }

    const saved = await this.ctx.repository.saveProfile({
      userId,
      status: existing.status,
      currentStep: existing.currentStep,
      data: existing.data,
      dismissed: true,
      now: this.ctx.now().toISOString(),
    });

    return {
      status: saved.status,
      currentStep: saved.currentStep as OnboardingStep,
      profile: saved.data,
      dismissed: saved.dismissed,
      completedAt: saved.completedAt,
    };
  }

  /**
   * Complete the onboarding and generate the initial plan.
   *
   * The operation is safe to retry: when the user already has an initial
   * plan, the existing plan is returned instead of creating a second one.
   */
  async complete(
    userId: string,
  ): Promise<{ status: OnboardingStatus; plan: PlanSummary }> {
    const profile = await this.ctx.repository.findProfile(userId);

    if (profile?.status === "COMPLETED") {
      const existingPlan = await this.ctx.repository.findInitialPlan(userId);
      if (existingPlan) {
        return {
          status: "COMPLETED",
          plan: this.ctx.planService.summarize(existingPlan.data),
        };
      }
    }

    const answers = profile?.data ?? {};
    const missing = missingRequiredFields(answers);
    if (missing.length > 0) {
      throw onboardingErrors.incomplete(
        "Some answers are still missing. Please review your plan before building it.",
      );
    }

    const now = this.ctx.now();
    const plan = this.ctx.planService.generate(answers, now);

    const stored = await this.ctx.repository.createInitialPlan({
      id: generateToken(16),
      userId,
      data: plan,
      now: now.toISOString(),
    });

    await this.ctx.repository.completeProfile(userId, now.toISOString());

    // The onboarding is the moment the trial of AIVO Pro starts. The trial
    // never fails the onboarding: a user without a trial is better than a
    // user without an initial plan.
    await this.startTrial(userId);

    // The plan is written, so the state of the user is materialized. The
    // snapshot never fails the onboarding either: the user has a plan even
    // when the state could not be computed.
    await this.materializeState(userId);

    return {
      status: "COMPLETED",
      plan: this.ctx.planService.summarize(stored.data),
    };
  }

  /**
   * Start the trial of AIVO Pro.
   *
   * The trial is best effort: a failure never breaks the onboarding, because
   * the onboarding is what matters for the user. The trial is granted exactly
   * once, so a retry of the onboarding never extends it.
   */
  private async startTrial(userId: string): Promise<void> {
    if (!this.ctx.startTrial) {
      return;
    }

    try {
      await this.ctx.startTrial(userId);
    } catch {
      // The trial is a gift, not a requirement: the onboarding stays valid.
    }
  }

  /**
   * Materialize the state of the user.
   *
   * The state is best effort: a failure never breaks the onboarding, because
   * the plan is what matters for the user. The read of the state repairs it
   * later anyway, so a user whose state was not written still sees it.
   */
  private async materializeState(userId: string): Promise<void> {
    if (!this.ctx.healthSnapshot) {
      return;
    }

    try {
      await this.ctx.healthSnapshot.recomputeQuietly(
        userId,
        "ONBOARDING_COMPLETED",
      );
    } catch {
      // The state is a summary: the onboarding stays valid without it.
    }
  }
}

/**
 * Merge the answers of a step into the stored profile.
 *
 * Only the fields the client actually sent are overwritten, so an answer that
 * was deliberately left out stays untouched.
 */
function mergeProfile(
  existing: OnboardingProfile,
  incoming: OnboardingProfile,
): OnboardingProfile {
  const merged: OnboardingProfile = { ...existing };

  for (const [key, value] of Object.entries(incoming)) {
    if (value === undefined) {
      continue;
    }
    (merged as Record<string, unknown>)[key] = value;
  }

  return merged;
}

/**
 * The step a resuming client continues from.
 *
 * The stored step is where the user stopped. When an earlier required answer
 * is still missing, the user continues from that step instead, so a partially
 * finished onboarding is never silently skipped.
 */
export function resumeStep(
  profile: OnboardingProfile,
  storedStep: OnboardingStep,
): OnboardingStep {
  if (storedStep === "WELCOME" || storedStep === "REVIEW") {
    return storedStep;
  }

  const incomplete = firstIncompleteStep(profile);
  if (incomplete === "REVIEW") {
    return storedStep;
  }

  const storedIndex = ONBOARDING_STEPS.indexOf(storedStep);
  const incompleteIndex = ONBOARDING_STEPS.indexOf(incomplete);

  return incompleteIndex < storedIndex ? incomplete : storedStep;
}

/**
 * The first step that still has missing required answers.
 *
 * The server uses it to tell a resuming client where to continue.
 */
export function firstIncompleteStep(
  profile: OnboardingProfile,
): OnboardingStep {
  const requiredByStep: Partial<
    Record<OnboardingStep, (keyof OnboardingProfile)[]>
  > = {
    PRIMARY_GOAL: ["primaryGoal"],
    BASIC_PROFILE: ["units", "age"],
    BODY_PROFILE: ["heightCm", "weightKg"],
    ACTIVITY_LEVEL: ["activityLevel"],
    TRAINING_EXPERIENCE: ["trainingExperience"],
    WORKOUT_FREQUENCY: ["workoutDaysPerWeek"],
  };

  for (const step of ONBOARDING_STEPS) {
    const fields = requiredByStep[step];
    if (!fields) {
      continue;
    }
    const incomplete = fields.some((field) => profile[field] === undefined);
    if (incomplete) {
      return step;
    }
  }

  return "REVIEW";
}
