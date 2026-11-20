import type {
  ActivityLevel,
  Goal,
  InitialPlan,
  OnboardingProfile,
  PlanSummary,
  WorkoutPreference,
} from "@aivo/types";
import { nutritionTarget } from "@aivo/analytics";

/** The daily step goal for each activity level. */
const DAILY_STEPS: Record<ActivityLevel, number> = {
  SEDENTARY: 6000,
  LIGHTLY_ACTIVE: 7500,
  ACTIVE: 9000,
  VERY_ACTIVE: 11000,
};

/** The default training focus for each primary goal. */
const DEFAULT_FOCUS: Record<Goal, WorkoutPreference[]> = {
  LOSE_FAT: ["STRENGTH", "CARDIO"],
  BUILD_MUSCLE: ["STRENGTH"],
  IMPROVE_FITNESS: ["MIXED"],
  MAINTAIN_HEALTH: ["MIXED"],
  BUILD_HEALTHIER_HABITS: ["WALKING", "MOBILITY"],
};

/** The weekly split for each realistic number of training days. */
const WEEKLY_SPLITS: Record<number, string[]> = {
  1: ["Full body"],
  2: ["Full body", "Conditioning"],
  3: ["Strength", "Full body", "Cardio & mobility"],
  4: ["Strength", "Full body", "Cardio & mobility", "Conditioning"],
  5: ["Strength", "Strength", "Full body", "Cardio & mobility", "Conditioning"],
  6: [
    "Strength",
    "Strength",
    "Full body",
    "Cardio & mobility",
    "Conditioning",
    "Recovery",
  ],
  7: [
    "Strength",
    "Strength",
    "Full body",
    "Cardio & mobility",
    "Conditioning",
    "Recovery",
    "Active recovery",
  ],
};

/**
 * The lowest number of calories a target may carry.
 *
 * The floor is the conservative one of the safety policy: it applies to
 * everybody, and the policy of the sex raises it further when it lands.
 */
const CALORIE_FLOOR = 1200;

/** The default session length when the user did not provide one. */
const DEFAULT_SESSION_MINUTES = 30;

function round(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * The initial plan generation.
 *
 * The calculation is deterministic: the same profile always produces the same
 * plan, so the user can regenerate or edit their profile without the plan
 * silently changing underneath them.
 *
 * The plan is a starting point, not a medical assessment. When the profile is
 * missing the inputs the energy model needs, the nutrition targets are not
 * produced at all instead of being guessed.
 */
export class PlanService {
  /**
   * Generate the initial plan for a completed onboarding profile.
   */
  generate(profile: OnboardingProfile, generatedAt: Date): InitialPlan {
    const goal = profile.primaryGoal ?? "MAINTAIN_HEALTH";
    const activityLevel = profile.activityLevel ?? "SEDENTARY";
    const daysPerWeek = profile.workoutDaysPerWeek ?? 3;
    const sessionMinutes =
      profile.workoutDurationMinutes ?? DEFAULT_SESSION_MINUTES;
    const focus = profile.workoutPreferences?.length
      ? profile.workoutPreferences
      : DEFAULT_FOCUS[goal];

    return {
      goal,
      nutrition: this.calculateNutrition(profile, goal, activityLevel),
      training: {
        daysPerWeek,
        sessionMinutes,
        focus,
        weeklySplit: WEEKLY_SPLITS[daysPerWeek] ?? WEEKLY_SPLITS[3]!,
      },
      movement: {
        dailySteps: DAILY_STEPS[activityLevel],
      },
      generatedAt: generatedAt.toISOString(),
    };
  }

  /**
   * The nutrition target of a profile, on its own.
   *
   * The profile feature recomputes it when the user edits the body, so the
   * target follows the body without the training part of the plan changing
   * underneath the user. The formula is the one of `generate`.
   */
  nutrition(profile: OnboardingProfile): InitialPlan["nutrition"] {
    return this.calculateNutrition(
      profile,
      profile.primaryGoal ?? "MAINTAIN_HEALTH",
      profile.activityLevel ?? "SEDENTARY",
    );
  }

  /**
   * Reduce a plan to the summary the clients display.
   */
  summarize(plan: InitialPlan): PlanSummary {
    return {
      goal: plan.goal,
      workoutsPerWeek: plan.training.daysPerWeek,
      averageSessionMinutes: plan.training.sessionMinutes,
      dailySteps: plan.movement.dailySteps,
      nutrition: plan.nutrition,
      createdAt: plan.generatedAt,
    };
  }

  /**
   * Calculate the nutrition targets.
   *
   * The formula belongs to the energy engine of `@aivo/analytics`, so the
   * onboarding and the recalibration can never disagree about the number.
   *
   * @returns The targets, or `null` when the profile does not contain the
   * inputs the energy model needs.
   */
  private calculateNutrition(
    profile: OnboardingProfile,
    goal: Goal,
    activityLevel: ActivityLevel,
  ): InitialPlan["nutrition"] {
    const { age, heightCm, weightKg, physiologicalProfile } = profile;
    if (age === undefined || heightCm === undefined || weightKg === undefined) {
      return null;
    }
    if (physiologicalProfile !== "FEMALE" && physiologicalProfile !== "MALE") {
      return null;
    }

    const target = nutritionTarget(
      {
        weightKg,
        heightCm,
        age,
        physiologicalProfile,
        activityLevel,
      },
      goal,
      CALORIE_FLOOR,
    );

    if (!target) {
      return null;
    }

    return {
      dailyCalories: target.calories,
      proteinGrams: target.proteinGrams,
      fatGrams: target.fatGrams,
      carbohydrateGrams: target.carbohydrateGrams,
    };
  }
}
