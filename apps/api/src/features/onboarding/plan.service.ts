import type {
  ActivityLevel,
  Goal,
  InitialPlan,
  OnboardingProfile,
  PlanSummary,
  WorkoutPreference,
} from "@aivo/types";

/**
 * The activity multiplier of the Mifflin-St Jeor energy model.
 *
 * The multipliers are the standard ones of the model; they express how much
 * of the daily baseline energy a person spends on movement.
 */
const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHTLY_ACTIVE: 1.375,
  ACTIVE: 1.55,
  VERY_ACTIVE: 1.725,
};

/** The daily step goal for each activity level. */
const DAILY_STEPS: Record<ActivityLevel, number> = {
  SEDENTARY: 6000,
  LIGHTLY_ACTIVE: 7500,
  ACTIVE: 9000,
  VERY_ACTIVE: 11000,
};

/** The energy adjustment applied for the primary goal. */
const GOAL_CALORIE_ADJUSTMENT: Record<Goal, number> = {
  LOSE_FAT: -0.15,
  BUILD_MUSCLE: 0.1,
  IMPROVE_FITNESS: 0,
  MAINTAIN_HEALTH: 0,
  BUILD_HEALTHIER_HABITS: 0,
};

/** The protein target in grams per kilogram of body weight. */
const GOAL_PROTEIN_PER_KG: Record<Goal, number> = {
  LOSE_FAT: 1.6,
  BUILD_MUSCLE: 2,
  IMPROVE_FITNESS: 1.6,
  MAINTAIN_HEALTH: 1.2,
  BUILD_HEALTHIER_HABITS: 1.4,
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

    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    const basal = physiologicalProfile === "MALE" ? base + 5 : base - 161;

    const maintenance = basal * ACTIVITY_FACTORS[activityLevel];
    const calories = Math.max(
      1200,
      round(maintenance * (1 + GOAL_CALORIE_ADJUSTMENT[goal])),
    );

    const proteinGrams = round(weightKg * GOAL_PROTEIN_PER_KG[goal]);
    const fatGrams = round((calories * 0.25) / 9);
    const carbohydrateGrams = Math.max(
      0,
      round((calories - proteinGrams * 4 - fatGrams * 9) / 4),
    );

    return {
      dailyCalories: calories,
      proteinGrams,
      fatGrams,
      carbohydrateGrams,
    };
  }
}
