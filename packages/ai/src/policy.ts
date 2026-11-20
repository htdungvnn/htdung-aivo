import type {
  AiBudget,
  AiFeature,
  AiModelTier,
  AiPolicy,
  AiTask,
} from "./types";

/**
 * The policies of the features.
 *
 * A policy is the contract between a feature and the router: it says which
 * tier the feature starts at, how far the feature may escalate and how much
 * it may spend. The features never name a model, and the router never
 * invents a policy.
 */

/**
 * The largest number of attempts of one request.
 *
 * The chain of the fallback is finite: a request never runs more than three
 * attempts, whatever the policy of the feature says.
 */
export const AI_MAX_ATTEMPTS = 3;

/**
 * The relative budgets of the tasks.
 *
 * The budgets are relative on purpose: they are expressed as a multiple of
 * the price of the cheapest model of the tier, so a change of the prices of
 * the providers never invalidates them. A feature that asks for a `LOW`
 * budget may spend about six times the price of the cheapest model of its
 * tier, which covers a first attempt and an escalation.
 *
 * The `VERY_LOW` budget covers a first attempt and the escalation to the
 * next tier: the cheapest model of the balanced text is about three and a
 * half times the price of the cheapest model of the cheap text, so a factor
 * below four would make the escalation of the specification unreachable.
 */
export const AI_BUDGET_TIERS: Record<
  AiBudget,
  { defaultAttempts: number; costFactor: number }
> = {
  VERY_LOW: { defaultAttempts: 2, costFactor: 4 },
  LOW: { defaultAttempts: 2, costFactor: 6 },
  MEDIUM: { defaultAttempts: 3, costFactor: 30 },
  HIGH: { defaultAttempts: 3, costFactor: 120 },
};

/**
 * The ladder of the escalation.
 *
 * When the cheapest model of a tier fails, the router climbs the ladder
 * until it finds a tier that is stronger. The ladder is finite, so a request
 * never runs forever.
 */
export const AI_ESCALATION_LADDER: AiModelTier[] = [
  "CHEAP_TEXT",
  "BALANCED_TEXT",
  "STRONG_REASONING",
];

/**
 * The policies of the features, keyed by the feature and the task.
 *
 * The key is the feature and the task, separated by a dot, so a feature can
 * have several policies: the nutrition recognizes a photo with a vision
 * model and a sentence with a cheap one.
 */
export const AI_FEATURE_POLICIES: Record<string, AiPolicy> = {
  "ONBOARDING.EXTRACTION": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "VERY_LOW",
  },
  "NUTRITION.FOOD_TEXT_RECOGNITION": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "VERY_LOW",
  },
  "NUTRITION.FOOD_IMAGE_RECOGNITION": {
    tier: "VISION",
    maxAttempts: 3,
    budget: "MEDIUM",
  },
  /**
   * The recalculation of the nutrition of a meal from its photo.
   *
   * It is a second vision inference of a scanned meal, so it starts at the
   * same tier as the recognition and escalates the same way.
   */
  "NUTRITION.FOOD_IMAGE_REESTIMATION": {
    tier: "VISION",
    maxAttempts: 2,
    budget: "MEDIUM",
  },
  "NUTRITION.MEAL_RECOMMENDATION": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "LOW",
  },
  "NUTRITION.WEEKLY_MEAL_PLAN": {
    tier: "BALANCED_TEXT",
    maxAttempts: 2,
    budget: "MEDIUM",
  },
  "WORKOUT.PLAN": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "LOW",
  },
  "WORKOUT.WEEKLY_PLAN": {
    tier: "BALANCED_TEXT",
    maxAttempts: 2,
    budget: "MEDIUM",
  },
  "SCHEDULE.EXPLANATION": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "VERY_LOW",
  },
  "SCHEDULE.WEEKLY_PLAN": {
    tier: "BALANCED_TEXT",
    maxAttempts: 2,
    budget: "MEDIUM",
  },
  "COACH.INTENT_DETECTION": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "VERY_LOW",
  },
  "COACH.COMPLEX_REASONING": {
    tier: "STRONG_REASONING",
    maxAttempts: 2,
    budget: "HIGH",
  },
  "COACH.CHAT": {
    tier: "BALANCED_TEXT",
    maxAttempts: 3,
    budget: "MEDIUM",
  },
  "ANALYTICS.INSIGHT_EXPLANATION": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "LOW",
  },
  "MISSION.PERSONALIZED": {
    tier: "CHEAP_TEXT",
    maxAttempts: 2,
    budget: "LOW",
  },
  "SEARCH.EMBEDDING": {
    tier: "EMBEDDING",
    maxAttempts: 2,
    budget: "VERY_LOW",
  },
  "SAFETY.CLASSIFICATION": {
    tier: "SAFETY",
    maxAttempts: 2,
    budget: "VERY_LOW",
  },
};

/**
 * The policy of a feature and a task.
 *
 * @returns The policy, or `null` when the feature has no policy for the
 * task. A request without a policy is refused: the router never guesses the
 * budget of a feature.
 */
export function resolveAiPolicy(
  feature: AiFeature,
  task: AiTask,
): AiPolicy | null {
  return AI_FEATURE_POLICIES[`${feature}.${task}`] ?? null;
}