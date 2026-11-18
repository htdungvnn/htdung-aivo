/**
 * The AI routing of AIVO.
 *
 * The package holds the model registry, the tiers, the policies of the
 * features, the cost estimation and the candidate selection.
 *
 * Everything here is pure: no clock, no database, no network and no model
 * identifier that is not configuration. The API owns the execution, the
 * fallback chain and the usage logging; the features only describe what
 * they need.
 */

export type {
  AiBudget,
  AiCapability,
  AiComplexity,
  AiFeature,
  AiFeaturePolicies,
  AiLatency,
  AiModelDefinition,
  AiModelRegistry,
  AiModelRegistryOptions,
  AiModelTier,
  AiPolicy,
  AiQuality,
  AiRequest,
  AiRouteRequest,
  AiTask,
} from "./types";

export { createAiModelRegistry, findAiModel } from "./registry";

export {
  blendedCostPerMillion,
  estimateAiCost,
  estimateAiTokens,
} from "./cost";

export {
  AI_BUDGET_TIERS,
  AI_ESCALATION_LADDER,
  AI_FEATURE_POLICIES,
  resolveAiPolicy,
} from "./policy";

export {
  AI_PROMPT_BUDGETS,
  buildCompactPrompt,
  clampText,
  compactFacts,
  encodeFacts,
  fitHistory,
  resolveAiPromptBudget,
  type AiPromptBudget,
} from "./prompt";

export {
  candidateTiers,
  selectAiCandidates,
  tierForComplexity,
  type AiCandidate,
} from "./router";