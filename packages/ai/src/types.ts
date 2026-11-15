/**
 * The contracts of the AI routing.
 *
 * A feature never names a model. It names a tier and describes what the
 * request needs, and the router resolves the cheapest model that satisfies
 * the description. The identifiers of the models and their prices live in the
 * registry, which is configuration, never in the business logic of a feature.
 */

/** The feature a request belongs to. */
export type AiFeature =
  | "AUTH"
  | "ONBOARDING"
  | "NUTRITION"
  | "WORKOUT"
  | "SCHEDULE"
  | "COACH"
  | "ANALYTICS"
  | "MISSION"
  | "REPORT";

/** The task of a request, inside its feature. */
export type AiTask = string;

/** What a model must be able to do for a request to be routed to it. */
export type AiCapability =
  | "TEXT"
  | "VISION"
  | "JSON"
  | "REASONING"
  | "EMBEDDING"
  | "SAFETY";

/** How hard the task is. */
export type AiComplexity = "LOW" | "MEDIUM" | "HIGH";

/** How fast the answer is needed. */
export type AiLatency = "REALTIME" | "NORMAL" | "BACKGROUND";

/** How good the answer has to be. */
export type AiQuality = "LOW" | "NORMAL" | "HIGH";

/**
 * The logical tier of a model.
 *
 * A feature asks for a tier and never for a model identifier, so a model can
 * be replaced without touching a single feature.
 */
export type AiModelTier =
  | "CHEAP_TEXT"
  | "BALANCED_TEXT"
  | "STRONG_REASONING"
  | "VISION"
  | "EMBEDDING"
  | "SAFETY";

/** The relative budget of a task. */
export type AiBudget = "VERY_LOW" | "LOW" | "MEDIUM" | "HIGH";

/**
 * The request of an inference, as a feature describes it.
 *
 * The request carries no payload: the payload is the task-specific context of
 * the feature, and it never travels with the routing decision.
 */
export type AiRequest = {
  feature: AiFeature;
  task: AiTask;
  complexity: AiComplexity;
  capabilities: AiCapability[];
  latency: AiLatency;
  quality: AiQuality;
  /** The largest cost the request may reach, in US dollars. */
  maxCost?: number;
};

/**
 * A request that goes to the router.
 *
 * It is an `AiRequest` and the tier the policy of the feature resolved.
 */
export type AiRouteRequest = AiRequest & {
  tier: AiModelTier;
};

/**
 * A model of the registry.
 *
 * The prices are the estimated prices of a million tokens. They are estimates
 * and they are configuration: they are refreshed, never hardcoded in a
 * feature.
 */
export type AiModelDefinition = {
  /** The identifier of the model, as the provider names it. */
  id: string;
  /** The tier the model belongs to. */
  tier: AiModelTier;
  /** What the model can do. */
  capabilities: AiCapability[];
  /** The modalities the model accepts. */
  inputModalities: ("TEXT" | "IMAGE")[];
  /** The modalities the model produces. */
  outputModalities: ("TEXT" | "JSON" | "VECTOR")[];
  /** The estimated price of a million input tokens, in US dollars. */
  inputCostPerMillion: number;
  /** The estimated price of a million output tokens, in US dollars. */
  outputCostPerMillion: number;
  /** The largest context the model accepts, in tokens. */
  maxContext: number;
  /** The smallest quality the model reaches. */
  quality: AiQuality;
  /** The latency the model answers in. */
  latency: AiLatency;
  /** False when the model must not be used. */
  enabled: boolean;
  /**
   * The order of the model inside its tier.
   *
   * A smaller number is tried first. The order breaks the ties of the cost,
   * so two models of the same price never depend on the order of the map.
   */
  priority: number;
};

/** The registry of the models. */
export type AiModelRegistry = {
  /** Every model of the registry, the disabled ones included. */
  all: AiModelDefinition[];
  /** The models of a tier. */
  byTier(tier: AiModelTier): AiModelDefinition[];
  /** A model by its identifier. */
  find(id: string): AiModelDefinition | null;
};

/** The options of the registry. */
export type AiModelRegistryOptions = {
  models: AiModelDefinition[];
};

/**
 * The rules of a feature.
 *
 * The policy is what a feature is allowed to do: the tier it starts at, how
 * far it may escalate and how much it may spend.
 */
export type AiPolicy = {
  /** The tier the feature starts at. */
  tier: AiModelTier;
  /** The largest number of attempts of one request. */
  maxAttempts: number;
  /** The relative budget of the task. */
  budget: AiBudget;
};

/** The policies of the features, keyed by the feature and the task. */
export type AiFeaturePolicies = Record<string, AiPolicy>;
