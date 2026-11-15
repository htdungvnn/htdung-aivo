import { estimateAiCost } from "./cost";
import { AI_ESCALATION_LADDER } from "./policy";
import type {
  AiCapability,
  AiComplexity,
  AiModelDefinition,
  AiModelRegistry,
  AiModelTier,
  AiQuality,
  AiRouteRequest,
} from "./types";

/**
 * The candidate selection of the router.
 *
 * The selection is the cost-first rule of the specification: a model is a
 * candidate only when it satisfies every requirement of the request, and
 * the candidates are then ranked by their price. The cheapest candidate that
 * satisfies the request wins.
 */

/** A model that satisfies the requirements of a request. */
export type AiCandidate = {
  model: AiModelDefinition;
  /** The estimated cost of the request on this model, in US dollars. */
  estimatedCost: number;
};

/**
 * The order of the qualities, from the weakest to the strongest.
 */
const QUALITY_ORDER: Record<AiQuality, number> = {
  LOW: 0,
  NORMAL: 1,
  HIGH: 2,
};

/**
 * The order of the complexities, from the simplest to the hardest.
 */
const COMPLEXITY_ORDER: Record<AiComplexity, number> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
};

/**
 * The tier a request needs for a given complexity.
 *
 * A simple task never needs a strong reasoning model, and a hard task never
 * runs on a cheap one.
 */
export function tierForComplexity(
  tier: AiModelTier,
  complexity: AiComplexity,
): AiModelTier {
  if (tier === "VISION" || tier === "EMBEDDING" || tier === "SAFETY") {
    return tier;
  }

  if (complexity === "HIGH") {
    return "STRONG_REASONING";
  }

  if (complexity === "MEDIUM" && tier === "CHEAP_TEXT") {
    return "BALANCED_TEXT";
  }

  return tier;
}

/**
 * Check that a model satisfies a capability of a request.
 */
function supportsCapability(
  model: AiModelDefinition,
  capability: AiCapability,
): boolean {
  if (capability === "VISION") {
    return (
      model.capabilities.includes("VISION") &&
      model.inputModalities.includes("IMAGE")
    );
  }

  if (capability === "JSON") {
    return model.outputModalities.includes("JSON");
  }

  if (capability === "EMBEDDING") {
    return model.outputModalities.includes("VECTOR");
  }

  return model.capabilities.includes(capability);
}

/**
 * Check that a model can hold the context of a request.
 */
function supportsContext(
  model: AiModelDefinition,
  estimatedInputTokens: number): boolean {
  return estimatedInputTokens <= model.maxContext;
}

/**
 * Check that a model reaches the quality a request needs.
 */
function meetsQuality(model: AiModelDefinition, quality: AiQuality): boolean {
  return QUALITY_ORDER[model.quality] >= QUALITY_ORDER[quality];
}

/**
 * The tiers a request may use.
 *
 * A request starts at its own tier and may climb the ladder when the models
 * of its tier fail. The specialized tiers never climb: a vision request never
 * runs on a text model.
 */
export function candidateTiers(tier: AiModelTier): AiModelTier[] {
  if (tier === "VISION" || tier === "EMBEDDING" || tier === "SAFETY") {
    return [tier];
  }

  const start = AI_ESCALATION_LADDER.indexOf(tier);

  if (start === -1) {
    return [tier];
  }

  return AI_ESCALATION_LADDER.slice(start);
}

/**
 * Select the candidates of a request, cheapest first.
 *
 * A model is a candidate only when it satisfies every requirement of the
 * request: the capabilities, the modality, the context, the quality, the
 * latency and the enablement. A model that does not satisfy them is
 * removed, never downgraded.
 *
 * @param request The request, with the tier the policy resolved.
 * @param registry The registry of the models.
 * @param tiers The tiers the candidates are selected in.
 * @param estimatedInputTokens The estimated number of the tokens of the input.
 * @param estimatedOutputTokens The estimated number of the tokens of the answer.
 * @returns The candidates, cheapest first.
 */
export function selectAiCandidates(
  request: AiRouteRequest,
  registry: AiModelRegistry,
  tiers: AiModelTier[],
  estimatedInputTokens: number,
  estimatedOutputTokens: number,
): AiCandidate[] {
  const candidates: AiCandidate[] = [];

  for (const tier of tiers) {
    for (const model of registry.byTier(tier)) {
      if (!model.enabled) {
        continue;
      }
      if (
        !request.capabilities.every((capability) =>
          supportsCapability(model, capability),
        )
      ) {
        continue;
      }
      if (!supportsContext(model, estimatedInputTokens)) {
        continue;
      }
      if (!meetsQuality(model, request.quality)) {
        continue;
      }
      if (request.latency === "REALTIME" && model.latency !== "REALTIME") {
        continue;
      }

      const estimatedCost = estimateAiCost(
        model,
        estimatedInputTokens,
        estimatedOutputTokens,
      );

      if (request.maxCost !== undefined && estimatedCost > request.maxCost) {
        continue;
      }

      candidates.push({ model, estimatedCost });
    }
  }

  return candidates.sort((left, right) => {
    if (left.estimatedCost !== right.estimatedCost) {
      return left.estimatedCost - right.estimatedCost;
    }
    return left.model.priority - right.model.priority;
  });
}

export { COMPLEXITY_ORDER, QUALITY_ORDER };